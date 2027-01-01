import { useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { backtestQueryKeys } from '../lib/backtestQueries';
import { useAuthStore, type User } from '../store/useAuthStore';

export function LocalSessionBridge({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      try {
        const { data } = await api.get<{ user: User }>('/auth/me');
        if (active && data?.user) {
          void queryClient.removeQueries({ queryKey: backtestQueryKeys.root });
          setUser(data.user);
        }
      } catch {
        if (active) {
          void queryClient.removeQueries({ queryKey: backtestQueryKeys.root });
          setUser(null);
        }
      }
    }

    void hydrateSession();
    return () => {
      active = false;
    };
  }, [queryClient, setUser]);

  return <>{children}</>;
}
