import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@clerk/react';
import { setAuthTokenProvider } from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';

export function ClerkSessionBridge({ children }: { children: ReactNode }) {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const [isReady, setIsReady] = useState(false);
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const fetchMe = useAuthStore((state) => state.fetchMe);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);

  useEffect(() => {
    let isCurrentSession = true;
    setIsReady(false);
    setSyncError(null);

    if (!isLoaded) return () => { isCurrentSession = false; };

    if (!isSignedIn) {
      setAuthTokenProvider(null);
      setAuthenticated(false);
      setIsReady(true);
      return () => { isCurrentSession = false; };
    }

    setAuthTokenProvider(getToken);
    setAuthenticated(false);
    void fetchMe()
      .then(() => {
        if (isCurrentSession) {
          setAuthenticated(true);
          setSyncedUserId(userId);
          setIsReady(true);
        }
      })
      .catch((error: unknown) => {
        if (!isCurrentSession) return;
        const message = error instanceof Error ? error.message : 'La synchronisation du compte a échoué.';
        setSyncError(message);
      });

    return () => { isCurrentSession = false; };
  }, [fetchMe, getToken, isLoaded, isSignedIn, retryCount, setAuthenticated, userId]);

  if (import.meta.env.DEV && !isLoaded) return children;

  if (
    !isReady
    || (Boolean(isSignedIn) && syncedUserId !== userId)
    || (!isSignedIn && isAuthenticated)
  ) {
    return (
      <div className="route-loading" role="status">
        {syncError ? (
          <div className="auth-sync-error">
            <strong>Connexion établie, synchronisation indisponible.</strong>
            <span>{syncError}</span>
            <button type="button" onClick={() => setRetryCount((count) => count + 1)}>Réessayer</button>
          </div>
        ) : (
          'Vérification de votre session sécurisée…'
        )}
      </div>
    );
  }

  return children;
}
