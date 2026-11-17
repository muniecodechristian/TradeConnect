type AssetIllustrationProps = {
  symbol: string;
  className?: string;
};

const assetImages: Record<string, string[]> = {
  XAUUSD: ['/markets/gold.svg', '/markets/us.svg'],
  EURUSD: ['/markets/eu.svg', '/markets/us.svg'],
  GBPUSD: ['/markets/gb.svg', '/markets/us.svg'],
  USDJPY: ['/markets/us.svg', '/markets/jp.svg'],
  USDCAD: ['/markets/us.svg', '/markets/ca.svg'],
  EURGBP: ['/markets/eu.svg', '/markets/gb.svg'],
  GBPCHF: ['/markets/gb.svg', '/markets/ch.svg'],
  AUDUSD: ['/markets/au.svg', '/markets/us.svg'],
  NZDUSD: ['/markets/nz.svg', '/markets/us.svg'],
  BTCUSD: ['/markets/btc.svg'],
  BTCUSDT: ['/markets/btc.svg'],
  ETHUSD: ['/markets/eth.svg'],
  ETHUSDT: ['/markets/eth.svg'],
};

const alternativeAssetIcons: Record<string, string> = {
  XAU: '/markets/gold.svg',
  EUR: '/markets/eu.svg',
  GBP: '/markets/gb.svg',
  USD: '/markets/us.svg',
  JPY: '/markets/jp.svg',
  CAD: '/markets/ca.svg',
  CHF: '/markets/ch.svg',
  AUD: '/markets/au.svg',
  NZD: '/markets/nz.svg',
};

export function resolveAssetVisual(symbol: string) {
  const normalized = symbol?.trim().toUpperCase();
  if (!normalized) {
    return { label: 'Asset', icons: [], accent: '#94a3b8' };
  }

  const direct = assetImages[normalized];
  if (direct) {
    return { label: normalized, icons: direct, accent: '#8bb8ff' };
  }

  const matches = normalized.match(/[A-Z]{3,4}/g) ?? [];
  const icons = matches
    .flatMap((part) => {
      const icon = alternativeAssetIcons[part] ?? null;
      return icon ? [icon] : [];
    })
    .filter((item, index, array) => array.indexOf(item) === index);

  if (icons.length) {
    return { label: normalized, icons, accent: '#8bb8ff' };
  }

  return { label: normalized, icons: [], accent: '#94a3b8' };
}

export function AssetIllustration({ symbol, className = '' }: AssetIllustrationProps) {
  const resolved = resolveAssetVisual(symbol);
  const images = resolved.icons.length ? resolved.icons : [];

  if (!images.length) {
    return (
      <span className={`asset-illustration asset-illustration-fallback ${className}`} aria-hidden="true" title={resolved.label}>
        {resolved.label.slice(0, 1) || '?'}
      </span>
    );
  }

  return (
    <span className={`asset-illustration${images.length > 1 ? ' asset-illustration-pair' : ''} ${className}`} aria-hidden="true" title={resolved.label}>
      {images.map((src) => <img key={`${resolved.label}-${src}`} src={src} alt="" />)}
    </span>
  );
}
