import { type CSSProperties, type FormEvent, useEffect, useState } from 'react';
import axios from 'axios';
import { Dices, Loader2, Lock, X } from 'lucide-react';
import { z } from 'zod';
import { api } from '../lib/api';
import {
  CRYPTO_PAIRS,
  FOREX_PAIRS,
  METAL_PAIRS,
  TIMEFRAMES,
  type MarketTimeframe,
} from '../lib/backtestChartHelpers';
import { BacktestAssetBadge } from './BacktestAssetBadge';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
} from './ui/select';

export interface BacktestSessionDto {
  _id: string;
  userId?: string;
  name?: string;
  description?: string;
  symbol: string;
  timeframe: MarketTimeframe;
  from: number;
  to: number;
  leverage?: number;
  replayCursor: number;
  replaySpeed: number;
  status: 'created' | 'running' | 'paused' | 'completed';
  initialBalance: number;
  balance: number;
  equity: number;
  commission: number;
  createdAt: string;
  updatedAt: string;
}

const BALANCE_PRESETS = [10_000, 25_000, 50_000, 100_000, 250_000] as const;

const sessionFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Le nom de la session est requis.').max(120, 'Maximum 120 caractères.'),
    description: z.string().trim().max(500, 'Maximum 500 caractères.').optional(),
    symbol: z.string().trim().regex(/^[A-Z0-9]{5,20}$/, 'Symbole invalide.'),
    timeframe: z.enum(TIMEFRAMES),
    initialBalance: z
      .number({ message: 'Montant invalide.' })
      .positive('Le montant doit être supérieur à 0.')
      .max(1_000_000_000, 'Montant trop élevé.'),
    fromDate: z.string().min(1, 'La date de début est requise.'),
    toDate: z.string().min(1, 'La date de fin est requise.'),
  })
  .superRefine((values, ctx) => {
    const fromSec = Math.floor(Date.parse(`${values.fromDate}T00:00:00Z`) / 1000);
    const toSec = Math.floor(Date.parse(`${values.toDate}T23:59:59Z`) / 1000);
    if (!Number.isFinite(fromSec) || fromSec < 0) {
      ctx.addIssue({ code: 'custom', path: ['fromDate'], message: 'Date de début invalide.' });
    }
    if (!Number.isFinite(toSec) || toSec <= 0) {
      ctx.addIssue({ code: 'custom', path: ['toDate'], message: 'Date de fin invalide.' });
    }
    if (Number.isFinite(fromSec) && Number.isFinite(toSec) && fromSec >= toSec) {
      ctx.addIssue({
        code: 'custom',
        path: ['toDate'],
        message: 'La date de fin doit être postérieure à la date de début.',
      });
    }
  });

function todayIsoUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function monthsAgoIsoUtc(months: number): string {
  const date = new Date();
  date.setUTCMonth(date.getUTCMonth() - months);
  return date.toISOString().slice(0, 10);
}

function randomStartDateBefore(endDateIso: string): string {
  const endMs = Date.parse(`${endDateIso}T00:00:00Z`);
  const minMs = Date.UTC(2020, 0, 1);
  const safeMax = Math.max(minMs + 7 * 86_400_000, endMs - 30 * 86_400_000);
  const randomMs = minMs + Math.floor(Math.random() * (safeMax - minMs));
  return new Date(randomMs).toISOString().slice(0, 10);
}

interface BacktestSessionModalProps {
  theme: 'dark' | 'light';
  onClose: () => void;
  onCreated: (session: BacktestSessionDto) => void;
}

export function BacktestSessionModal({ theme, onClose, onCreated }: BacktestSessionModalProps) {
  const defaultEnd = todayIsoUtc();
  const [name, setName] = useState('EURUSD · Replay');
  const [description, setDescription] = useState('');
  const [symbol, setSymbol] = useState('EURUSD');
  const [timeframe, setTimeframe] = useState<MarketTimeframe>('1d');
  const [balanceInput, setBalanceInput] = useState('10000');
  const [fromDate, setFromDate] = useState(() => monthsAgoIsoUtc(6));
  const [toDate, setToDate] = useState(defaultEnd);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [hasCustomName, setHasCustomName] = useState(false);

  const isDark = theme === 'dark';
  const surface = isDark ? '#111827' : '#ffffff';
  const subtleBg = isDark ? '#0b1220' : '#f8fafc';
  const border = isDark ? '#1e293b' : '#e2e8f0';
  const text = isDark ? '#f1f5f9' : '#0f172a';
  const muted = isDark ? '#94a3b8' : '#64748b';

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  function handleSymbolChange(nextSymbol: string) {
    setSymbol(nextSymbol);
    if (!hasCustomName) setName(`${nextSymbol} · Replay`);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError('');

    const parsed = sessionFormSchema.safeParse({
      name,
      description: description || undefined,
      symbol: symbol.trim().toUpperCase(),
      timeframe,
      initialBalance: Number(balanceInput),
      fromDate,
      toDate,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    const fromSec = Math.floor(Date.parse(`${parsed.data.fromDate}T00:00:00Z`) / 1000);
    const nowSec = Math.floor(Date.now() / 1000);
    const rawToSec = Math.floor(Date.parse(`${parsed.data.toDate}T23:59:59Z`) / 1000);
    const toSec = Math.min(rawToSec, nowSec);

    if (fromSec >= toSec) {
      setFieldErrors({ toDate: 'La date de fin doit être postérieure à la date de début.' });
      return;
    }

    setSubmitting(true);
    try {
      // userId is NEVER sent by the client — injected server-side by authMiddleware.
      // leverage is strictly locked to 1 (1:1) on both client and server.
      const { data } = await api.post<{ session: BacktestSessionDto }>('/backtest/sessions', {
        name: parsed.data.name,
        description: parsed.data.description,
        symbol: parsed.data.symbol,
        timeframe: parsed.data.timeframe,
        initialBalance: parsed.data.initialBalance,
        from: fromSec,
        to: toSec,
        leverage: 1,
      });
      onCreated(data.session);
    } catch (error) {
      if (axios.isAxiosError<{ message?: string }>(error)) {
        const status = error.response?.status;
        if (status === 401) {
          setServerError('Vous devez être connecté pour créer une session de backtest.');
        } else {
          setServerError(error.response?.data?.message || 'Impossible de créer la session.');
        }
      } else {
        setServerError('Erreur réseau lors de la création de la session.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={styles.backdrop}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bt-create-session-title"
        style={{ ...styles.modal, backgroundColor: surface, borderColor: border, color: text }}
      >
        <header style={{ ...styles.header, borderBottomColor: border }}>
          <div>
            <h2 id="bt-create-session-title" style={styles.title}>
              Nouvelle session de backtest
            </h2>
            <p style={{ ...styles.subtitle, color: muted }}>
              Configure ton environnement de simulation avant de lancer le replay.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Fermer"
            style={{ ...styles.closeBtn, color: muted }}
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={(event) => void handleSubmit(event)} style={styles.form} noValidate>
          {/* Section 1: Identity */}
          <div style={styles.section}>
            <div style={styles.field}>
              <label htmlFor="bt-session-name" style={styles.label}>
                Nom de la session <span style={styles.required}>*</span>
              </label>
              <input
                id="bt-session-name"
                type="text"
                maxLength={120}
                value={name}
                onChange={(event) => {
                  setHasCustomName(true);
                  setName(event.target.value);
                }}
                placeholder="Ex. EURUSD - Session Londres"
                style={{
                  ...styles.input,
                  backgroundColor: subtleBg,
                  borderColor: fieldErrors.name ? '#f23645' : border,
                  color: text,
                }}
              />
              {fieldErrors.name && <span style={styles.errorText}>{fieldErrors.name}</span>}
            </div>

            <div style={styles.field}>
              <div style={styles.labelRow}>
                <label htmlFor="bt-session-desc" style={styles.label}>
                  Description <span style={{ color: muted, fontWeight: 400 }}>(optionnel)</span>
                </label>
                <span style={{ fontSize: 11, color: muted }}>{description.length}/500</span>
              </div>
              <textarea
                id="bt-session-desc"
                maxLength={500}
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Stratégie testée, règles d'entrée, objectifs..."
                style={{
                  ...styles.textarea,
                  backgroundColor: subtleBg,
                  borderColor: fieldErrors.description ? '#f23645' : border,
                  color: text,
                }}
              />
              {fieldErrors.description && <span style={styles.errorText}>{fieldErrors.description}</span>}
            </div>
          </div>

          {/* Section 2: Market & Account */}
          <div style={{ ...styles.section, ...styles.gridTwo }}>
            <div style={styles.field}>
              <label style={styles.label}>
                Actif <span style={styles.required}>*</span>
              </label>
              <Select onValueChange={handleSymbolChange} value={symbol}>
                <SelectTrigger
                  aria-label="Choisir l'actif"
                  style={{
                    ...styles.selectTrigger,
                    backgroundColor: subtleBg,
                    borderColor: fieldErrors.symbol ? '#f23645' : border,
                    color: text,
                  }}
                >
                  <span style={styles.assetInline}>
                    <BacktestAssetBadge symbol={symbol} size={20} />
                    <span style={{ fontWeight: 600 }}>{symbol}</span>
                  </span>
                </SelectTrigger>
                <SelectContent align="start">
                  <SelectGroup>
                    <SelectLabel>Forex</SelectLabel>
                    {FOREX_PAIRS.map((pair) => (
                      <SelectItem value={pair} key={pair}>
                        <span style={styles.assetInline}>
                          <BacktestAssetBadge symbol={pair} size={18} />
                          <span>{pair}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Crypto</SelectLabel>
                    {CRYPTO_PAIRS.map((pair) => (
                      <SelectItem value={pair} key={pair}>
                        <span style={styles.assetInline}>
                          <BacktestAssetBadge symbol={pair} size={18} />
                          <span>{pair}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Métaux</SelectLabel>
                    {METAL_PAIRS.map((pair) => (
                      <SelectItem value={pair} key={pair}>
                        <span style={styles.assetInline}>
                          <BacktestAssetBadge symbol={pair} size={18} />
                          <span>{pair}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {fieldErrors.symbol && <span style={styles.errorText}>{fieldErrors.symbol}</span>}
            </div>

            <div style={styles.field}>
              <label htmlFor="bt-session-leverage" style={styles.label}>
                Effet de levier
              </label>
              <div
                style={{
                  ...styles.lockedInput,
                  backgroundColor: isDark ? 'rgba(30, 41, 59, 0.55)' : '#f1f5f9',
                  borderColor: border,
                  color: muted,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, color: text }}>
                  <Lock size={13} color={muted} />
                  <input
                    id="bt-session-leverage"
                    type="text"
                    value="1:1"
                    readOnly
                    disabled
                    aria-readonly="true"
                    style={{ ...styles.lockedInputInner, color: text }}
                  />
                </span>
                <span style={{ ...styles.lockedBadge, backgroundColor: isDark ? '#1e293b' : '#e2e8f0', color: muted }}>
                  Non modifiable
                </span>
              </div>
            </div>
          </div>

          <div style={styles.field}>
            <span style={styles.label}>Unité de temps</span>
            <div style={styles.pillRow}>
              {TIMEFRAMES.map((tf) => {
                const active = timeframe === tf;
                return (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    aria-pressed={active}
                    style={{
                      ...styles.pill,
                      borderColor: active ? '#2563eb' : border,
                      backgroundColor: active ? '#2563eb' : subtleBg,
                      color: active ? '#ffffff' : text,
                    }}
                  >
                    {tf.toUpperCase()}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={styles.field}>
            <label htmlFor="bt-session-balance" style={styles.label}>
              Montant du compte ($) <span style={styles.required}>*</span>
            </label>
            <div style={styles.pillRow}>
              {BALANCE_PRESETS.map((preset) => {
                const active = Number(balanceInput) === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBalanceInput(String(preset))}
                    style={{
                      ...styles.pill,
                      borderColor: active ? '#2563eb' : border,
                      backgroundColor: active
                        ? isDark
                          ? 'rgba(37, 99, 235, 0.22)'
                          : 'rgba(37, 99, 235, 0.1)'
                        : subtleBg,
                      color: active ? '#3b82f6' : text,
                    }}
                  >
                    {`$${preset / 1000}K`}
                  </button>
                );
              })}
            </div>
            <input
              id="bt-session-balance"
              type="number"
              min={1}
              step="any"
              value={balanceInput}
              onChange={(event) => setBalanceInput(event.target.value)}
              style={{
                ...styles.input,
                marginTop: 4,
                backgroundColor: subtleBg,
                borderColor: fieldErrors.initialBalance ? '#f23645' : border,
                color: text,
              }}
            />
            {fieldErrors.initialBalance && <span style={styles.errorText}>{fieldErrors.initialBalance}</span>}
          </div>

          {/* Section 3: Dates */}
          <div style={{ ...styles.section, ...styles.gridTwo }}>
            <div style={styles.field}>
              <div style={styles.labelRow}>
                <label htmlFor="bt-session-from" style={styles.label}>
                  Date de début <span style={styles.required}>*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setFromDate(randomStartDateBefore(toDate))}
                  style={{ ...styles.randomBtn, color: '#3b82f6' }}
                  title="Choisir une date de début aléatoire (blind test)"
                >
                  <Dices size={12} />
                  <span>Aléatoire</span>
                </button>
              </div>
              <input
                id="bt-session-from"
                type="date"
                max={toDate}
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                style={{
                  ...styles.input,
                  backgroundColor: subtleBg,
                  borderColor: fieldErrors.fromDate ? '#f23645' : border,
                  color: text,
                }}
              />
              {fieldErrors.fromDate && <span style={styles.errorText}>{fieldErrors.fromDate}</span>}
            </div>

            <div style={styles.field}>
              <div style={styles.labelRow}>
                <label htmlFor="bt-session-to" style={styles.label}>
                  Date de fin <span style={styles.required}>*</span>
                </label>
                <span style={{ fontSize: 10.5, color: muted }}>Défaut : dernière bougie</span>
              </div>
              <input
                id="bt-session-to"
                type="date"
                min={fromDate}
                max={defaultEnd}
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
                style={{
                  ...styles.input,
                  backgroundColor: subtleBg,
                  borderColor: fieldErrors.toDate ? '#f23645' : border,
                  color: text,
                }}
              />
              {fieldErrors.toDate && <span style={styles.errorText}>{fieldErrors.toDate}</span>}
            </div>
          </div>

          {serverError && (
            <div role="alert" style={styles.serverError}>
              {serverError}
            </div>
          )}

          <footer style={{ ...styles.footer, borderTopColor: border }}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{ ...styles.cancelBtn, borderColor: border, color: text }}
            >
              Annuler
            </button>
            <button type="submit" disabled={submitting} style={styles.submitBtn}>
              {submitting && <Loader2 size={14} className="animate-spin" />}
              <span>{submitting ? 'Création...' : 'Créer la session'}</span>
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 80,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modal: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '92dvh',
    overflowY: 'auto',
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'solid',
    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    padding: '18px 20px 14px',
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
  },
  title: {
    margin: 0,
    fontSize: 17,
    fontWeight: 700,
    lineHeight: 1.25,
  },
  subtitle: {
    margin: '4px 0 0',
    fontSize: 12,
  },
  closeBtn: {
    border: 'none',
    background: 'transparent',
    padding: 4,
    cursor: 'pointer',
    borderRadius: 6,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
    padding: '16px 20px 18px',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  gridTwo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: 12,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 5,
  },
  labelRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
  },
  required: {
    color: '#ef4444',
  },
  input: {
    height: 38,
    padding: '0 11px',
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'solid',
    fontSize: 13,
    outline: 'none',
    width: '100%',
  },
  textarea: {
    padding: '8px 11px',
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'solid',
    fontSize: 13,
    outline: 'none',
    resize: 'vertical',
    fontFamily: 'inherit',
  },
  selectTrigger: {
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'solid',
    padding: '0 11px',
    fontSize: 13,
    width: '100%',
  },
  assetInline: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
  },
  lockedInput: {
    height: 38,
    padding: '0 10px',
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'solid',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'not-allowed',
  },
  lockedInputInner: {
    border: 'none',
    background: 'transparent',
    outline: 'none',
    width: 40,
    fontSize: 13,
    fontWeight: 700,
    cursor: 'not-allowed',
  },
  lockedBadge: {
    fontSize: 10,
    fontWeight: 600,
    padding: '2px 7px',
    borderRadius: 999,
  },
  pillRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    height: 29,
    padding: '0 10px',
    borderRadius: 7,
    borderWidth: 1,
    borderStyle: 'solid',
    fontSize: 11.5,
    fontWeight: 600,
    cursor: 'pointer',
  },
  randomBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    border: 'none',
    background: 'transparent',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
    padding: 0,
  },
  errorText: {
    fontSize: 11,
    color: '#f23645',
  },
  serverError: {
    padding: '9px 12px',
    borderRadius: 8,
    backgroundColor: 'rgba(242, 54, 69, 0.12)',
    border: '1px solid rgba(242, 54, 69, 0.35)',
    color: '#f87171',
    fontSize: 12,
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 14,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopStyle: 'solid',
  },
  cancelBtn: {
    height: 36,
    padding: '0 14px',
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'solid',
    background: 'transparent',
    fontSize: 12.5,
    fontWeight: 600,
    cursor: 'pointer',
  },
  submitBtn: {
    height: 36,
    padding: '0 18px',
    borderRadius: 8,
    border: 'none',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    cursor: 'pointer',
  },
};
