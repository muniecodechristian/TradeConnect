import axios from 'axios';
import { ArrowUpRight, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { calculateTradeMetrics } from '../lib/tradeCalculations';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { useStrategiesStore } from '../store/useStrategiesStore';
import { useTradesStore } from '../store/useTradesStore';
import './AddTradeModal.css';

const positiveNumberText = (allowEmpty = false) => z.string().trim().refine(
  (value) => (allowEmpty && value === '') || (
    Number.isFinite(Number(value)) && Number(value) > 0
  ),
  'Saisis un nombre strictement positif.',
);

const optionalNumberText = z.string().trim().refine(
  (value) => value === '' || Number.isFinite(Number(value)),
  'Saisis un nombre valide.',
);

const tradeFormSchema = z.object({
  symbol: z.string().trim().min(1).max(20).regex(/^[A-Z0-9._/-]+$/i, 'Symbole invalide.'),
  portfolioId: z.string().regex(/^[a-f\d]{24}$/i, 'Sélectionne un portefeuille valide.'),
  side: z.enum(['buy', 'sell']),
  openedAt: z.string().min(1, "La date d'entrée est obligatoire."),
  closedAt: z.string(),
  plannedEntryPrice: positiveNumberText(true),
  entryPrice: positiveNumberText(),
  exitPrice: positiveNumberText(true),
  stopLoss: positiveNumberText(true),
  takeProfit: positiveNumberText(true),
  contractSize: positiveNumberText(),
  quantity: positiveNumberText(),
  commission: optionalNumberText,
  swap: optionalNumberText,
  strategy: z.string().trim().max(120),
  tradeType: z.enum(['scalping', 'day', 'swing']),
  timeframe: z.enum(['1m', '5m', '15m', '30m', '1h', '4h', '1d']),
  setup: z.string().trim().max(120),
  emotion: z.enum(['', 'calm', 'fomo', 'revenge', 'greed', 'fear', 'anxious', 'confident']),
  followedPlan: z.enum(['', 'yes', 'no']),
  notes: z.string().max(2000).regex(/^[^\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]*$/, 'Notes invalides.'),
}).superRefine((values, context) => {
  const openedAt = Date.parse(values.openedAt);
  const closedAt = values.closedAt ? Date.parse(values.closedAt) : undefined;

  if (!Number.isFinite(openedAt)) {
    context.addIssue({ code: 'custom', path: ['openedAt'], message: "Vérifie la date d'entrée." });
  }
  if (Boolean(values.exitPrice) !== Boolean(values.closedAt)) {
    context.addIssue({
      code: 'custom',
      path: ['closedAt'],
      message: 'Renseigne ensemble le prix et la date de sortie.',
    });
  }
  if (values.closedAt && (!Number.isFinite(closedAt) || (closedAt as number) < openedAt)) {
    context.addIssue({
      code: 'custom',
      path: ['closedAt'],
      message: 'La date de sortie doit être valide et après la date d’entrée.',
    });
  }
});

type TradeFormState = z.infer<typeof tradeFormSchema>;

interface AddTradeModalProps {
  onClose: () => void;
  onCreatePortfolio: () => void;
}

function localDateTimeValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function optionalNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function quoteCurrency(symbol: string): string {
  return symbol.endsWith('USDT') ? 'USDT' : symbol.slice(-3) || '—';
}

export default function AddTradeModal({ onClose, onCreatePortfolio }: AddTradeModalProps) {
  const createTrade = useTradesStore((state) => state.createTrade);
  const portfolios = usePortfolioStore((state) => state.portfolios);
  const selectedPortfolioId = usePortfolioStore((state) => state.selectedPortfolioId);
  const portfoliosLoading = usePortfolioStore((state) => state.isLoading);
  const portfoliosError = usePortfolioStore((state) => state.error);
  const setSelectedPortfolioId = usePortfolioStore((state) => state.setSelectedPortfolioId);
  const strategies = useStrategiesStore((state) => state.strategies);
  const fetchStrategies = useStrategiesStore((state) => state.fetchStrategies);
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<TradeFormState>({
    resolver: zodResolver(tradeFormSchema),
    mode: 'onBlur',
    defaultValues: {
      symbol: 'EURUSD',
      portfolioId: selectedPortfolioId ?? '',
      side: 'buy',
      openedAt: localDateTimeValue(new Date()),
      closedAt: '',
      plannedEntryPrice: '',
      entryPrice: '',
      exitPrice: '',
      stopLoss: '',
      takeProfit: '',
      contractSize: '100000',
      quantity: '0.1',
      commission: '0',
      swap: '0',
      strategy: '',
      tradeType: 'day',
      timeframe: '15m',
      setup: '',
      emotion: '',
      followedPlan: '',
      notes: '',
    },
  });
  const form = watch();
  useEffect(() => {
    void fetchStrategies();
  }, [fetchStrategies]);

  useEffect(() => {
    const currentPortfolioId = getValues('portfolioId');
    const currentExists = portfolios.some((portfolio) => portfolio.id === currentPortfolioId);
    if (!currentExists && portfolios.length > 0) {
      const nextId = portfolios.some((portfolio) => portfolio.id === selectedPortfolioId)
        ? selectedPortfolioId!
        : portfolios[0].id;
      setValue('portfolioId', nextId, { shouldValidate: true });
    }
  }, [getValues, portfolios, selectedPortfolioId, setValue]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  function bindField<K extends keyof TradeFormState>(
    key: K,
    onChange?: (value: string) => void,
  ) {
    const field = register(key);
    return {
      ...field,
      value: watch(key),
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const value = event.currentTarget.value;
        field.onChange(event);
        onChange?.(value);
      },
    };
  }

  const entryPrice = optionalNumber(form.entryPrice);
  const quantity = optionalNumber(form.quantity);
  const contractSize = optionalNumber(form.contractSize);
  const exitPrice = optionalNumber(form.exitPrice);
  const commission = optionalNumber(form.commission) ?? 0;
  const swap = optionalNumber(form.swap) ?? 0;
  const metrics = useMemo(() => {
    if (entryPrice === undefined || entryPrice <= 0 || quantity === undefined || quantity <= 0) return {};
    return calculateTradeMetrics({
      side: form.side,
      entryPrice,
      exitPrice,
      quantity,
      contractSize,
      stopLoss: optionalNumber(form.stopLoss),
      takeProfit: optionalNumber(form.takeProfit),
      plannedEntryPrice: optionalNumber(form.plannedEntryPrice),
    });
  }, [
    contractSize,
    entryPrice,
    exitPrice,
    form.plannedEntryPrice,
    form.side,
    form.stopLoss,
    form.takeProfit,
    quantity,
  ]);
  const estimatedNetPnL = metrics.profit === undefined
    ? undefined
    : roundMoney(roundMoney(metrics.profit) + roundMoney(commission) + roundMoney(swap));
  async function handleValidSubmit(values: TradeFormState) {
    setFormError('');
    const portfolio = portfolios.find((item) => item.id === values.portfolioId);
    if (!portfolio) {
      setFormError('Choisis un portefeuille valide avant de créer ce trade.');
      return;
    }
    try {
      await createTrade({
        symbol: values.symbol.trim().toUpperCase(),
        portfolioId: portfolio.id,
        accountName: portfolio.name,
        side: values.side,
        entryPrice: Number(values.entryPrice),
        plannedEntryPrice: optionalNumber(values.plannedEntryPrice),
        exitPrice: optionalNumber(values.exitPrice),
        quantity: Number(values.quantity),
        contractSize: Number(values.contractSize),
        stopLoss: optionalNumber(values.stopLoss),
        takeProfit: optionalNumber(values.takeProfit),
        commission: optionalNumber(values.commission) ?? 0,
        swap: optionalNumber(values.swap) ?? 0,
        strategy: values.strategy.trim() || undefined,
        tradeType: values.tradeType,
        timeframe: values.timeframe,
        setup: values.setup.trim() || undefined,
        emotion: values.emotion || undefined,
        followedPlan: values.followedPlan === '' ? undefined : values.followedPlan === 'yes',
        notes: values.notes.trim() || undefined,
        openedAt: new Date(values.openedAt).toISOString(),
        closedAt: values.closedAt ? new Date(values.closedAt).toISOString() : undefined,
      });
      setSelectedPortfolioId(portfolio.id);
      onClose();
    } catch (saveError) {
      const apiMessage = axios.isAxiosError<{ message?: string }>(saveError)
        ? saveError.response?.data?.message
        : undefined;
      setFormError(apiMessage || (saveError instanceof Error ? saveError.message : "Impossible d'enregistrer le trade."));
    }
  }

  const validationMessage = Object.values(errors).find((fieldError) => fieldError?.message)?.message;

  return (
    <div className="add-trade-modal-backdrop" onClick={onClose} role="presentation">
      <section
        aria-labelledby="add-trade-modal-title"
        aria-modal="true"
        className="add-trade-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
    <main className="add-trade-page">
      <header className="add-trade-heading">
        <div>
          <p>JOURNAL DE TRADING · SAISIE MANUELLE</p>
          <h1 id="add-trade-modal-title">Créer un trade</h1>
          <span>Enregistre l'exécution, son contexte et ses mesures de risque.</span>
        </div>
        <button aria-label="Fermer" className="add-trade-modal-close" onClick={onClose} type="button">
          <X size={18} />
        </button>
      </header>

      <form className="add-trade-form" noValidate onSubmit={handleSubmit(handleValidSubmit)}>
        {(formError || validationMessage) && (
          <p className="add-trade-error" role="alert">{formError || validationMessage}</p>
        )}
        <section className="add-trade-card">
          <div className="add-trade-card-heading">
            <div><span className="add-trade-step">01</span><div><h2>Exécution</h2><p>Actif, sens, dates et prix réellement exécutés.</p></div></div>
            <span className="add-trade-manual"><ArrowUpRight size={14} /> Saisie manuelle</span>
          </div>
          <div className="add-trade-grid">
            <label className="add-trade-field">
              <span>Actif / symbole</span>
              <input autoComplete="off" maxLength={20} placeholder="EURUSD" {...bindField('symbol')} />
            </label>
            <label className="add-trade-field">
              <span>Direction</span>
              <select {...bindField('side')}>
                <option value="buy">Buy · Achat</option>
                <option value="sell">Sell · Vente</option>
              </select>
            </label>
            <label className="add-trade-field">
              <span>Date et heure d'entrée</span>
              <input type="datetime-local" {...bindField('openedAt')} />
            </label>
            <label className="add-trade-field">
              <span>Date et heure de sortie</span>
              <input type="datetime-local" {...bindField('closedAt')} />
            </label>
            <label className="add-trade-field">
              <span>Prix d'entrée exécuté</span>
              <input min="0" step="any" type="number" {...bindField('entryPrice')} />
            </label>
            <label className="add-trade-field">
              <span>Prix de sortie exécuté</span>
              <input min="0" step="any" type="number" {...bindField('exitPrice')} />
            </label>
            <label className="add-trade-field">
              <span>Prix d'entrée prévu <small>(pour le slippage)</small></span>
              <input min="0" step="any" type="number" {...bindField('plannedEntryPrice')} />
            </label>
            <label className="add-trade-field">
              <span>Compte</span>
              <select
                disabled={portfoliosLoading || portfolios.length === 0}
                {...bindField('portfolioId', (value) => setSelectedPortfolioId(value || null))}
              >
                <option value="">{portfoliosLoading ? 'Chargement des comptes…' : 'Sélectionner un compte'}</option>
                {portfolios.map((portfolio) => (
                  <option key={portfolio.id} value={portfolio.id}>
                    {portfolio.name} · {portfolio.currency}
                  </option>
                ))}
              </select>
              {portfolios.length === 0 && !portfoliosLoading && (
                <>
                  <small>Facultatif pour continuer ; un portefeuille est nécessaire pour enregistrer un trade.</small>
                  <button
                    className="add-trade-create-account"
                    onClick={onCreatePortfolio}
                    type="button"
                  >
                    Créer un portefeuille démo
                  </button>
                </>
              )}
              {portfoliosError && <small className="add-trade-account-error" role="alert">{portfoliosError}</small>}
            </label>
          </div>
        </section>

        <section className="add-trade-card">
          <div className="add-trade-card-heading">
            <div><span className="add-trade-step">02</span><div><h2>Risque et résultat</h2><p>Les indicateurs ci-dessous sont calculés à partir des prix et du volume.</p></div></div>
          </div>
          <div className="add-trade-grid">
            <label className="add-trade-field">
              <span>Stop loss</span>
              <input min="0" step="any" type="number" {...bindField('stopLoss')} />
            </label>
            <label className="add-trade-field">
              <span>Take profit</span>
              <input min="0" step="any" type="number" {...bindField('takeProfit')} />
            </label>
            <label className="add-trade-field">
              <span>Taille du contrat</span>
              <input min="0" step="any" type="number" {...bindField('contractSize')} />
              <small>100&nbsp;000 unités correspond à un lot Forex standard ; adapte selon l'actif et ton broker.</small>
            </label>
            <label className="add-trade-field">
              <span>Lots</span>
              <input min="0" step="any" type="number" {...bindField('quantity')} />
            </label>
            <label className="add-trade-field">
              <span>Commission <small>(débit en négatif)</small></span>
              <input step="any" type="number" {...bindField('commission')} />
            </label>
            <label className="add-trade-field">
              <span>Swap <small>(débit en négatif)</small></span>
              <input step="any" type="number" {...bindField('swap')} />
            </label>
          </div>
          <div className="add-trade-metrics" aria-live="polite">
            <div><span>Risque / rendement</span><strong>{metrics.riskRewardRatio === undefined ? '—' : `1 : ${metrics.riskRewardRatio.toFixed(2)}`}</strong></div>
            <div><span>P&amp;L net estimé · {quoteCurrency(form.symbol.toUpperCase())}</span><strong className={estimatedNetPnL === undefined ? '' : estimatedNetPnL >= 0 ? 'is-positive' : 'is-negative'}>{estimatedNetPnL === undefined ? '—' : estimatedNetPnL.toFixed(2)}</strong></div>
            <div><span>Slippage défavorable (+) · prix</span><strong>{metrics.slippage === undefined ? '—' : `${metrics.slippage > 0 ? '+' : ''}${metrics.slippage.toFixed(6)}`}</strong></div>
          </div>
        </section>

        <section className="add-trade-card">
          <div className="add-trade-card-heading">
            <div><span className="add-trade-step">03</span><div><h2>Plan et contexte</h2><p>Ajoute les informations utiles à ton analyse rétrospective.</p></div></div>
          </div>
          <div className="add-trade-grid">
            <label className="add-trade-field">
              <span>Type de trade</span>
              <select {...bindField('tradeType')}>
                <option value="scalping">Scalping</option>
                <option value="day">Day trading</option>
                <option value="swing">Swing</option>
              </select>
            </label>
            <label className="add-trade-field">
              <span>Unité d'exécution</span>
              <select {...bindField('timeframe')}>
                <option value="1m">1 minute</option>
                <option value="5m">5 minutes</option>
                <option value="15m">15 minutes</option>
                <option value="30m">30 minutes</option>
                <option value="1h">1 heure</option>
                <option value="4h">4 heures</option>
                <option value="1d">1 jour</option>
              </select>
            </label>
            <label className="add-trade-field">
              <span>Stratégie</span>
              <input
                list="trade-strategy-catalog"
                maxLength={120}
                placeholder="Choisir ou saisir un nom"
                {...bindField('strategy')}
              />
              <datalist id="trade-strategy-catalog">
                {strategies.map((strategy) => (
                  <option key={strategy.id} value={strategy.name}>{strategy.description}</option>
                ))}
              </datalist>
            </label>
            <label className="add-trade-field">
              <span>Setup</span>
              <input maxLength={120} placeholder="Ex. pullback sur support" {...bindField('setup')} />
            </label>
            <label className="add-trade-field">
              <span>Émotion</span>
              <select {...bindField('emotion')}>
                <option value="">Non renseignée</option>
                <option value="calm">Calme</option>
                <option value="fomo">FOMO</option>
                <option value="revenge">Revenge</option>
                <option value="greed">Avidité</option>
                <option value="fear">Peur</option>
                <option value="anxious">Anxieux</option>
                <option value="confident">Confiant</option>
              </select>
            </label>
            <label className="add-trade-field">
              <span>Plan respecté</span>
              <select {...bindField('followedPlan')}>
                <option value="">Non renseigné</option>
                <option value="yes">Oui</option>
                <option value="no">Non</option>
              </select>
            </label>
            <label className="add-trade-field add-trade-field--wide">
              <span>Notes</span>
              <textarea placeholder="Contexte, observations et leçons à retenir…" rows={4} {...bindField('notes')} />
            </label>
          </div>
        </section>

        <footer className="add-trade-actions">
          <button className="add-trade-cancel" onClick={onClose} type="button">Annuler</button>
          <button className="add-trade-submit" disabled={isSubmitting || portfoliosLoading || portfolios.length === 0} type="submit">
            <Save size={15} /> {isSubmitting ? 'Enregistrement…' : 'Enregistrer le trade'}
          </button>
        </footer>
      </form>
    </main>
      </section>
    </div>
  );
}
