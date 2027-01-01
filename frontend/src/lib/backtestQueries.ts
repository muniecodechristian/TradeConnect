import type { QueryFunctionContext } from '@tanstack/react-query';
import { api } from './api';
import type { BacktestSessionDto } from '../components/BacktestSessionModal';

export interface BacktestOrderDto {
  _id?: string;
  side: 'buy' | 'sell';
  requestedAt: number;
  fillPrice?: number;
  limitPrice?: number;
  quantity: number;
}

export interface BacktestSessionDetails {
  session: BacktestSessionDto;
  orders: BacktestOrderDto[];
}

export const backtestQueryKeys = {
  root: ['backtest'] as const,
  sessions: (userId: string) => ['backtest', 'sessions', userId] as const,
  session: (userId: string, sessionId: string) =>
    ['backtest', 'session', userId, sessionId] as const,
};

export const BACKTEST_LIST_STALE_TIME = 15_000;
export const BACKTEST_SESSION_STALE_TIME = 30_000;

export async function fetchBacktestSessions({
  signal,
}: QueryFunctionContext<ReturnType<typeof backtestQueryKeys.sessions>>) {
  const { data } = await api.get<{ sessions: BacktestSessionDto[] }>('/backtest/sessions', {
    signal,
  });
  return Array.isArray(data.sessions) ? data.sessions : [];
}

export async function fetchBacktestSession({
  queryKey,
  signal,
}: QueryFunctionContext<ReturnType<typeof backtestQueryKeys.session>>): Promise<BacktestSessionDetails> {
  const sessionId = queryKey[3];
  const { data } = await api.get<{
    session: BacktestSessionDto;
    orders?: BacktestOrderDto[];
  }>(`/backtest/sessions/${sessionId}`, { signal });

  return {
    session: data.session,
    orders: Array.isArray(data.orders) ? data.orders : [],
  };
}
