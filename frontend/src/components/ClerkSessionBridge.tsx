import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@clerk/react';
import { setAuthTokenProvider } from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';

export function ClerkSessionBridge({ children }: { children: ReactNode }) {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const [isReady, setIsReady] = useState(false);
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);
  const fetchMe = useAuthStore((state) => state.fetchMe);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);

  useEffect(() => {
    let isCurrentSession = true;
    setIsReady(false);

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
      .catch(() => {
        if (!isCurrentSession) return;
        console.warn('TradeConnect API synchronization failed; continuing in preview mode.');
        setSyncedUserId(userId);
        setIsReady(true);
      });

    return () => { isCurrentSession = false; };
  }, [fetchMe, getToken, isLoaded, isSignedIn, setAuthenticated, userId]);

  if (import.meta.env.DEV && !isLoaded) return children;

  if (
    !isReady
    || (Boolean(isSignedIn) && syncedUserId !== userId)
    || (!isSignedIn && isAuthenticated)
  ) {
    return (
      <div className="route-loading" role="status">
        Vérification de votre session sécurisée…
      </div>
    );
  }

  return children;
}
