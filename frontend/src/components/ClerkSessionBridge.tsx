import { useEffect, useState, type ReactNode } from 'react';
import { useAuth, useClerk } from '@clerk/react';
import { AuthLoadingScreen } from './AuthLoadingScreen';
import { setAuthTokenProvider } from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';
import { useTradesStore } from '../store/useTradesStore';

export function ClerkSessionBridge({ children }: { children: ReactNode }) {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const { signOut } = useClerk();
  const [isReady, setIsReady] = useState(false);
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const fetchMe = useAuthStore((state) => state.fetchMe);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const clearTrades = useTradesStore((state) => state.clearUserData);

  useEffect(() => {
    let isCurrentSession = true;
    setIsReady(false);
    setSyncError(null);

    if (!isLoaded) return () => { isCurrentSession = false; };

    if (!isSignedIn) {
      setAuthTokenProvider(null);
      setAuthenticated(false);
      clearTrades();
      setSyncedUserId(null);
      setIsReady(true);
      return () => { isCurrentSession = false; };
    }

    setAuthTokenProvider(getToken);
    setAuthenticated(false);
    clearTrades();
    void fetchMe()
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
  }, [clearTrades, fetchMe, getToken, isLoaded, isSignedIn, retryCount, setAuthenticated, userId]);

  if (
    !isReady
    || (Boolean(isSignedIn) && syncedUserId !== userId && !syncError)
    || (!isSignedIn && isAuthenticated)
  ) {
    return <AuthLoadingScreen />;
  }

  if (isSignedIn && syncError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080d13] px-4 text-slate-100">
        <section
          aria-labelledby="auth-sync-error-title"
          className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl"
        >
          <h1 className="text-xl font-semibold" id="auth-sync-error-title">
            Synchronisation du compte impossible
          </h1>
          <p className="mt-3 text-sm text-slate-300">
            Votre session Clerk est valide, mais le profil TradeConnect n’a pas pu être chargé.
            Réessayez ou déconnectez-vous.
          </p>
          <p className="mt-3 break-words text-xs text-rose-300" role="alert">{syncError}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950"
              onClick={() => setRetryCount((count) => count + 1)}
              type="button"
            >
              Réessayer
            </button>
            <button
              className="rounded-lg border border-white/15 px-4 py-2 text-sm text-slate-200"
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
        </section>
      </main>
    );
  }

  return children;
}
