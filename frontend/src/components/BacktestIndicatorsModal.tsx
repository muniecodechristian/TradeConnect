import { type CSSProperties, useEffect, useState } from 'react';
import { Check, LineChart, Search, X } from 'lucide-react';
import {
  INDICATOR_DEFINITIONS,
  type IndicatorId,
} from '../lib/backtestIndicators';

interface BacktestIndicatorsModalProps {
  theme: 'dark' | 'light';
  activeIndicators: IndicatorId[];
  onToggleIndicator: (id: IndicatorId) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function BacktestIndicatorsModal({
  theme,
  activeIndicators,
  onToggleIndicator,
  onClearAll,
  onClose,
}: BacktestIndicatorsModalProps) {
  const [query, setQuery] = useState('');

  const isDark = theme === 'dark';
  const surface = isDark ? '#131722' : '#ffffff';
  const subtle = isDark ? '#1e222d' : '#f8f9fd';
  const border = isDark ? '#2a2e39' : '#e0e3eb';
  const text = isDark ? '#d1d4dc' : '#131722';
  const muted = isDark ? '#787b86' : '#6a6d78';

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const filtered = INDICATOR_DEFINITIONS.filter((def) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      def.name.toLowerCase().includes(q)
      || def.shortLabel.toLowerCase().includes(q)
      || def.category.toLowerCase().includes(q)
    );
  });

  return (
    <div
      style={styles.backdrop}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Indicateurs techniques"
        style={{ ...styles.modal, backgroundColor: surface, borderColor: border, color: text }}
      >
        <header style={{ ...styles.header, borderBottomColor: border }}>
          <div style={styles.titleRow}>
            <LineChart size={16} color="#2962ff" />
            <h2 style={styles.title}>Indicateurs techniques</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            style={{ ...styles.closeBtn, color: muted }}
          >
            <X size={16} />
          </button>
        </header>

        <div style={{ ...styles.searchWrap, borderBottomColor: border }}>
          <div style={{ ...styles.searchBox, backgroundColor: subtle, borderColor: border }}>
            <Search size={14} color={muted} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher EMA, SMA, Bollinger, VWAP..."
              aria-label="Rechercher un indicateur"
              style={{ ...styles.searchInput, color: text }}
            />
          </div>
        </div>

        <div style={styles.list}>
          {filtered.map((def) => {
            const active = activeIndicators.includes(def.id);
            return (
              <button
                key={def.id}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleIndicator(def.id)}
                style={{
                  ...styles.item,
                  backgroundColor: active
                    ? isDark ? 'rgba(41, 98, 255, 0.14)' : 'rgba(41, 98, 255, 0.08)'
                    : 'transparent',
                  borderColor: active ? '#2962ff' : border,
                  color: text,
                }}
              >
                <div style={styles.itemLeft}>
                  <span style={{ ...styles.colorDot, backgroundColor: def.color }} />
                  <div style={{ textAlign: 'left', minWidth: 0 }}>
                    <div style={styles.itemName}>
                      <strong>{def.shortLabel}</strong>
                      <span style={{ color: muted, fontWeight: 400, fontSize: 11.5 }}>
                        · {def.category}
                      </span>
                    </div>
                    <div style={{ ...styles.itemDesc, color: muted }}>{def.description}</div>
                  </div>
                </div>

                <span
                  style={{
                    ...styles.checkCircle,
                    backgroundColor: active ? '#2962ff' : 'transparent',
                    borderColor: active ? '#2962ff' : border,
                  }}
                >
                  {active && <Check size={12} color="#ffffff" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>

        <footer style={{ ...styles.footer, borderTopColor: border }}>
          <span style={{ fontSize: 11.5, color: muted }}>
            {activeIndicators.length} actif{activeIndicators.length > 1 ? 's' : ''}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            {activeIndicators.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                style={{ ...styles.clearBtn, borderColor: border, color: '#f23645' }}
              >
                Tout retirer
              </button>
            )}
            <button type="button" onClick={onClose} style={styles.doneBtn}>
              Terminé
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 82,
    backgroundColor: 'rgba(2, 6, 23, 0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modal: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '84dvh',
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'solid',
    boxShadow: '0 22px 54px rgba(0, 0, 0, 0.48)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    margin: 0,
    fontSize: 14,
    fontWeight: 700,
  },
  closeBtn: {
    border: 'none',
    background: 'transparent',
    padding: 4,
    cursor: 'pointer',
  },
  searchWrap: {
    padding: '10px 16px',
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    height: 34,
    padding: '0 10px',
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'solid',
  },
  searchInput: {
    border: 'none',
    background: 'transparent',
    outline: 'none',
    fontSize: 12.5,
    width: '100%',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    padding: '12px 16px',
    overflowY: 'auto',
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: '10px 12px',
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'solid',
    cursor: 'pointer',
  },
  itemLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    flexShrink: 0,
  },
  itemName: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12.5,
  },
  itemDesc: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 1.35,
  },
  checkCircle: {
    width: 18,
    height: 18,
    borderRadius: 999,
    borderWidth: 1.5,
    borderStyle: 'solid',
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 16px',
    borderTopWidth: 1,
    borderTopStyle: 'solid',
  },
  clearBtn: {
    height: 30,
    padding: '0 10px',
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'solid',
    background: 'transparent',
    fontSize: 11.5,
    fontWeight: 600,
    cursor: 'pointer',
  },
  doneBtn: {
    height: 30,
    padding: '0 14px',
    borderRadius: 6,
    border: 'none',
    backgroundColor: '#2962ff',
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: 600,
    cursor: 'pointer',
  },
};
