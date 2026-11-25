import { useAuth } from '@clerk/expo';
import React, { useEffect } from 'react';
import { setAuthTokenProvider } from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';
import { useTradesStore } from '../store/useTradesStore';

export function ClerkSessionBridge({ children }: { children: React.ReactNode }) {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const fetchMe = useAuthStore((state) => state.fetchMe);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const fetchTrades = useTradesStore((state) => state.fetchTrades);
  const fetchStats = useTradesStore((state) => state.fetchStats);
  const loadDemoTrades = useTradesStore((state) => state.loadDemoTrades);

  useEffect(() => {
    let active = true;
    if (!isLoaded) return () => { active = false; };

    if (!isSignedIn) {
      setAuthTokenProvider(null);
      setAuthenticated(false);
      loadDemoTrades();
      return () => { active = false; };
    }

    setAuthTokenProvider(() => getToken());
    void fetchMe()
      .then(() => {
        if (!active) return;
        setAuthenticated(true);
        void fetchTrades();
        void fetchStats();
      })
      .catch(() => {
        if (!active) return;
        setAuthenticated(false);
        loadDemoTrades();
      });

    return () => {
      active = false;
    };
  }, [fetchMe, fetchStats, fetchTrades, getToken, isLoaded, isSignedIn, loadDemoTrades, setAuthenticated, userId]);

  return <>{children}</>;
}
