type AssetIllustrationProps = {
  symbol: string;
  className?: string;
};

const assetImages: Record<string, string[]> = {
  XAUUSD: ['/markets/gold.svg', '/markets/us.svg'],
  EURUSD: ['/markets/eu.svg', '/markets/us.svg'],
  GBPUSD: ['/markets/gb.svg', '/markets/us.svg'],
  USDJPY: ['/markets/us.svg', '/markets/jp.svg'],
  BTCUSD: ['/markets/btc.svg'],
  BTCUSDT: ['/markets/btc.svg'],
  ETHUSD: ['/markets/eth.svg'],
  ETHUSDT: ['/markets/eth.svg'],
};

export function AssetIllustration({ symbol, className = '' }: AssetIllustrationProps) {
  const images = assetImages[symbol.toUpperCase()];

  if (!images) {
    return (
      <span className={`asset-illustration asset-illustration-fallback ${className}`} aria-hidden="true">
        {symbol.slice(0, 1)}
      </span>
    );
  }

  return (
    <span className={`asset-illustration${images.length > 1 ? ' asset-illustration-pair' : ''} ${className}`} aria-hidden="true">
      {images.map((src) => <img key={src} src={src} alt="" />)}
    </span>
  );
}
