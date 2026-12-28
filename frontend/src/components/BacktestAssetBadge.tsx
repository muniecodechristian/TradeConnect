import { type CSSProperties } from 'react';

interface AssetBadgeProps {
  symbol: string;
  size?: number;
}

interface TokenVisual {
  src?: string;
  label: string;
  bg: string;
  fg: string;
  svgFlags?: 'CA' | 'CH' | 'AU' | 'NZ';
}

const EXISTING_ICONS: Record<string, string> = {
  BTC: '/markets/btc.svg',
  ETH: '/markets/eth.svg',
  EUR: '/markets/eu.svg',
  GBP: '/markets/gb.svg',
  USD: '/markets/us.svg',
  JPY: '/markets/jp.svg',
  XAU: '/markets/gold.svg',
};

const FALLBACK_STYLES: Record<string, Omit<TokenVisual, 'src'>> = {
  CAD: { label: 'CA', bg: '#d52b1e', fg: '#ffffff', svgFlags: 'CA' },
  CHF: { label: 'CH', bg: '#d52b1e', fg: '#ffffff', svgFlags: 'CH' },
  AUD: { label: 'AU', bg: '#012169', fg: '#ffffff', svgFlags: 'AU' },
  NZD: { label: 'NZ', bg: '#00247d', fg: '#ffffff', svgFlags: 'NZ' },
  XAG: { label: 'Ag', bg: '#94a3b8', fg: '#0f172a' },
  SOL: { label: 'SOL', bg: 'linear-gradient(135deg, #9945ff, #14f195)', fg: '#ffffff' },
  BNB: { label: 'BNB', bg: '#f3ba2f', fg: '#181a20' },
  XRP: { label: 'XRP', bg: '#1e293b', fg: '#ffffff' },
  ADA: { label: 'ADA', bg: '#0033ad', fg: '#ffffff' },
  DOGE: { label: 'Ð', bg: '#c2a633', fg: '#ffffff' },
  AVAX: { label: 'AV', bg: '#e84142', fg: '#ffffff' },
  LINK: { label: '⬡', bg: '#2a5ada', fg: '#ffffff' },
  LTC: { label: 'Ł', bg: '#345d9d', fg: '#ffffff' },
  USDT: { label: '₮', bg: '#26a17b', fg: '#ffffff' },
};

function splitPair(symbol: string): [string, string | null] {
  const clean = symbol.trim().toUpperCase();
  if (clean.endsWith('USDT') && clean.length > 4) {
    return [clean.slice(0, -4), null];
  }
  if (clean.endsWith('USD') && clean.length === 6) {
    return [clean.slice(0, 3), 'USD'];
  }
  if (clean.length === 6) {
    return [clean.slice(0, 3), clean.slice(3, 6)];
  }
  return [clean.slice(0, 3) || '?', null];
}

function resolveToken(code: string): TokenVisual {
  const src = EXISTING_ICONS[code];
  if (src) return { src, label: code, bg: '#1e293b', fg: '#ffffff' };
  const fallback = FALLBACK_STYLES[code];
  if (fallback) return fallback;
  return { label: code.slice(0, 3), bg: '#334155', fg: '#f8fafc' };
}

function FlagGlyph({ code }: { code: 'CA' | 'CH' | 'AU' | 'NZ' }) {
  if (code === 'CH') {
    return (
      <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
        <rect width="24" height="24" fill="#d52b1e" />
        <rect x="10" y="5" width="4" height="14" fill="#ffffff" />
        <rect x="5" y="10" width="14" height="4" fill="#ffffff" />
      </svg>
    );
  }
  if (code === 'CA') {
    return (
      <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
        <rect width="24" height="24" fill="#ffffff" />
        <rect width="6" height="24" fill="#d52b1e" />
        <rect x="18" width="6" height="24" fill="#d52b1e" />
        <path d="M12 6l1.2 3.2 2.8-.6-1.5 2.4 2 1.2-2.6.6.4 2.2-1.8-.8V18h-1v-3.8l-1.8.8.4-2.2-2.6-.6 2-1.2-1.5-2.4 2.8.6z" fill="#d52b1e" />
      </svg>
    );
  }
  const starColor = code === 'NZ' ? '#cc142b' : '#ffffff';
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <rect width="24" height="24" fill="#012169" />
      <rect width="12" height="12" fill="#012169" />
      <path d="M0 0L12 12M12 0L0 12" stroke="#ffffff" strokeWidth="2.4" />
      <path d="M0 0L12 12M12 0L0 12" stroke="#c8102e" strokeWidth="1.2" />
      <path d="M6 0V12M0 6H12" stroke="#ffffff" strokeWidth="3.2" />
      <path d="M6 0V12M0 6H12" stroke="#c8102e" strokeWidth="1.8" />
      <circle cx="17.5" cy="7.5" r="1.4" fill={starColor} />
      <circle cx="19.5" cy="13" r="1.3" fill={starColor} />
      <circle cx="16.5" cy="17.5" r="1.5" fill={starColor} />
      <circle cx="14" cy="12" r="1.1" fill={starColor} />
    </svg>
  );
}

function TokenCircle({ code, size, overlapStyle }: { code: string; size: number; overlapStyle?: CSSProperties }) {
  const visual = resolveToken(code);
  const fontSize = Math.max(7, Math.round(size * (visual.label.length >= 3 ? 0.34 : 0.42)));

  const circleStyle: CSSProperties = {
    width: size,
    height: size,
    borderRadius: '50%',
    overflow: 'hidden',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: visual.bg,
    color: visual.fg,
    fontSize,
    fontWeight: 700,
    lineHeight: 1,
    letterSpacing: '-0.02em',
    flexShrink: 0,
    border: '1.5px solid rgba(19, 23, 34, 0.85)',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.25)',
    ...overlapStyle,
  };

  if (visual.src) {
    return (
      <span style={circleStyle}>
        <img
          src={visual.src}
          alt=""
          draggable={false}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </span>
    );
  }

  if (visual.svgFlags) {
    return (
      <span style={circleStyle}>
        <FlagGlyph code={visual.svgFlags} />
      </span>
    );
  }

  return <span style={circleStyle}>{visual.label}</span>;
}

export function BacktestAssetBadge({ symbol, size = 18 }: AssetBadgeProps) {
  const [base, quote] = splitPair(symbol);

  if (!quote) {
    return (
      <span
        aria-hidden="true"
        style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}
      >
        <TokenCircle code={base} size={size} />
      </span>
    );
  }

  const pairSize = Math.max(14, size - 2);
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        flexShrink: 0,
        paddingRight: 2,
      }}
    >
      <TokenCircle code={base} size={pairSize} overlapStyle={{ zIndex: 2 }} />
      <TokenCircle
        code={quote}
        size={pairSize}
        overlapStyle={{ marginLeft: -Math.round(pairSize * 0.36), zIndex: 1 }}
      />
    </span>
  );
}
