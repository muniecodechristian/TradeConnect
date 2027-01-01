import { useEffect, useState, type ReactNode } from 'react';
import { useAuth, useClerk } from '@clerk/react';
import { useQueryClient } from '@tanstack/react-query';
import { PageLoadingSkeleton } from './PageLoadingSkeleton';
import { setAuthTokenProvider } from '../lib/api';
import { backtestQueryKeys } from '../lib/backtestQueries';
import { useAuthStore } from '../store/useAuthStore';
import { useStrategiesStore } from '../store/useStrategiesStore';
import { useTradesStore } from '../store/useTradesStore';

export function ClerkSessionBridge({ children }: { children: ReactNode }) {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const { signOut } = useClerk();
  const queryClient = useQueryClient();
  const [isReady, setIsReady] = useState(false);
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncAlertDismissed, setIsSyncAlertDismissed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const fetchMe = useAuthStore((state) => state.fetchMe);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const clearTrades = useTradesStore((state) => state.clearUserData);
  const clearStrategies = useStrategiesStore((state) => state.clearUserData);

  useEffect(() => {
    setIsSyncAlertDismissed(false);
  }, [syncError]);

  useEffect(() => {
    let isCurrentSession = true;
    setIsReady(false);
    setSyncError(null);

    if (!isLoaded) return () => { isCurrentSession = false; };

    if (!isSignedIn) {
      setAuthTokenProvider(null);
      setAuthenticated(false);
      void queryClient.removeQueries({ queryKey: backtestQueryKeys.root });
      clearTrades();
      clearStrategies();
      setSyncedUserId(null);
      setIsReady(true);
      return () => { isCurrentSession = false; };
    }

    setAuthTokenProvider(getToken);
    setAuthenticated(false);
    void queryClient.removeQueries({ queryKey: backtestQueryKeys.root });
    clearTrades();
    clearStrategies();
    void getToken({ skipCache: true })
      .then((sessionToken) => {
        if (!sessionToken) {
          throw new Error('Clerk n’a fourni aucun jeton de session valide.');
        }
        return fetchMe(sessionToken);
      })
      .then(() => {
        if (isCurrentSession) {
          setAuthenticated(true);
          setSyncedUserId(userId);
          setIsReady(true);
        }
      })
      .catch(() => {
        if (!isCurrentSession) return;
        const error = useAuthStore.getState().error;
        setSyncError(error ?? 'Impossible de synchroniser votre compte avec TradeConnect.');
        setIsReady(true);
      });

    return () => { isCurrentSession = false; };
  }, [clearStrategies, clearTrades, fetchMe, getToken, isLoaded, isSignedIn, queryClient, retryCount, setAuthenticated, userId]);

  if (
    !isReady
    || (Boolean(isSignedIn) && syncedUserId !== userId && !syncError)
    || (!isSignedIn && isAuthenticated)
  ) {
    return <PageLoadingSkeleton fullScreen showSignOut={Boolean(isSignedIn)} />;
  }

  return (
    <>
      {isSignedIn && syncError && !isSyncAlertDismissed && (
        <aside
          aria-labelledby="auth-sync-error-title"
          className="fixed left-1/2 top-3 z-[100] flex w-[min(94vw,48rem)] -translate-x-1/2 flex-col gap-3 rounded-xl border border-amber-300 bg-white px-3 py-3 text-slate-900 shadow-xl sm:flex-row sm:items-center sm:justify-between sm:px-4"
          role="alert"
        >
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold" id="auth-sync-error-title">
                Synchronisation du compte incomplète
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Vous pouvez continuer à utiliser l’application. Le profil et les données du compte
                risquent de ne pas être à jour.
              </p>
              <p className="mt-1 break-words text-xs text-rose-700">{syncError}</p>
            </div>
            <button
              aria-label="Masquer l’avertissement"
              className="shrink-0 rounded-lg px-2 py-1 text-lg leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              onClick={() => setIsSyncAlertDismissed(true)}
              type="button"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
            <button
              className="w-full rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold hover:bg-slate-200 sm:w-auto"
              onClick={() => setRetryCount((count) => count + 1)}
              type="button"
            >
              Réessayer
            </button>
            <button
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50 sm:w-auto"
              onClick={() => {
                void signOut().catch((error: unknown) => {
                  setSyncError(error instanceof Error ? error.message : 'La déconnexion Clerk a échoué.');
                });
              }}
              type="button"
            >
              Se déconnecter
            </button>
          </div>
        </aside>
      )}
      {children}
    </>
  );
}
