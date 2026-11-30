export type BinanceFeedStatus = 'connecting' | 'live' | 'reconnecting' | 'paused' | 'offline';

export interface DatafeedBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface DatafeedSymbolInfo {
  ticker?: string;
  name?: string;
  symbol?: string;
}

interface BinanceKlineMessage {
  k?: {
    t: number;
    o: string;
    h: string;
    l: string;
    c: string;
    v: string;
  };
}

interface Subscription {
  active: boolean;
  socket: WebSocket | null;
  retryTimer?: number;
  retryAttempt: number;
  hasConnected: boolean;
  onStatus?: (status: BinanceFeedStatus) => void;
  onVisibilityChange?: () => void;
}

const resolutions = new Set(['1m', '5m', '15m', '1h', '4h', '1d']);
const subscriptions = new Map<string, Subscription>();

export function subscribeBars(
  symbolInfo: DatafeedSymbolInfo,
  resolution: string,
  onRealtimeCallback: (bar: DatafeedBar) => void,
  subscriberUID: string,
  _onResetCacheNeededCallback?: () => void,
  onStatus?: (status: BinanceFeedStatus) => void,
): void {
  const symbol = (symbolInfo.ticker || symbolInfo.name || symbolInfo.symbol || '').toUpperCase();
  if (!/^[A-Z0-9]{5,20}$/.test(symbol)) {
    throw new Error('A valid Binance symbol is required to subscribe to live bars.');
  }
  if (!resolutions.has(resolution)) {
    throw new Error(`Unsupported Binance candle resolution: ${resolution}`);
  }
  if (!subscriberUID) {
    throw new Error('A subscriber UID is required to subscribe to live bars.');
  }

  unsubscribeBars(subscriberUID);

  const subscription: Subscription = {
    active: true,
    socket: null,
    retryAttempt: 0,
    hasConnected: false,
    onStatus,
  };
  subscriptions.set(subscriberUID, subscription);

  const isActive = () => subscription.active && subscriptions.get(subscriberUID) === subscription;
  const scheduleReconnect = () => {
    if (!isActive() || document.visibilityState === 'hidden') return;
    if (subscription.retryTimer !== undefined) return;
    subscription.onStatus?.('reconnecting');
    const delay = Math.min(30_000, 1000 * (2 ** Math.min(subscription.retryAttempt, 5)));
    subscription.retryAttempt += 1;
    subscription.retryTimer = window.setTimeout(() => {
      subscription.retryTimer = undefined;
      connect();
    }, delay);
  };

  const connect = () => {
    if (!isActive()) return;
    if (subscription.retryTimer !== undefined) {
      window.clearTimeout(subscription.retryTimer);
      subscription.retryTimer = undefined;
    }
    if (document.visibilityState === 'hidden') {
      subscription.onStatus?.('paused');
      return;
    }

    subscription.onStatus?.(subscription.hasConnected ? 'reconnecting' : 'connecting');
    try {
      subscription.socket = new WebSocket(
        `wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@kline_${resolution}`,
      );
    } catch {
      scheduleReconnect();
      return;
    }

    const socket = subscription.socket;
    socket.onopen = () => {
      if (!isActive()) return;
      subscription.hasConnected = true;
      subscription.retryAttempt = 0;
      subscription.onStatus?.('live');
    };
    socket.onmessage = (event) => {
      if (!isActive()) return;
      let message: BinanceKlineMessage;
      try {
        message = JSON.parse(String(event.data)) as BinanceKlineMessage;
      } catch {
        socket.close();
        return;
      }

      const kline = message.k;
      if (!kline) return;
      const bar: DatafeedBar = {
        time: kline.t,
        open: Number(kline.o),
        high: Number(kline.h),
        low: Number(kline.l),
        close: Number(kline.c),
        volume: Number(kline.v),
      };
      if (![bar.time, bar.open, bar.high, bar.low, bar.close, bar.volume].every(Number.isFinite)) return;
      onRealtimeCallback(bar);
    };
    socket.onerror = () => socket.close();
    socket.onclose = () => {
      if (subscription.socket !== socket) return;
      subscription.socket = null;
      if (!isActive()) return;
      if (document.visibilityState === 'hidden') {
        subscription.onStatus?.('paused');
        return;
      }
      scheduleReconnect();
    };
  };

  const onVisibilityChange = () => {
    if (!isActive()) return;
    if (document.visibilityState === 'hidden') {
      if (subscription.retryTimer !== undefined) window.clearTimeout(subscription.retryTimer);
      subscription.retryTimer = undefined;
      const socket = subscription.socket;
      subscription.socket = null;
      socket?.close(1000, 'tab hidden');
      subscription.onStatus?.('paused');
    } else if (!subscription.socket || subscription.socket.readyState >= WebSocket.CLOSING) {
      connect();
    }
  };

  document.addEventListener('visibilitychange', onVisibilityChange);
  subscription.onVisibilityChange = onVisibilityChange;
  connect();
}

export function unsubscribeBars(subscriberUID: string): void {
  const subscription = subscriptions.get(subscriberUID);
  if (!subscription) return;

  subscription.active = false;
  if (subscription.retryTimer !== undefined) window.clearTimeout(subscription.retryTimer);
  if (subscription.onVisibilityChange) {
    document.removeEventListener('visibilitychange', subscription.onVisibilityChange);
  }
  subscription.socket?.close(1000, 'subscription ended');
  subscriptions.delete(subscriberUID);
}
