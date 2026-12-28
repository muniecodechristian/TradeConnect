import { useEffect, type ReactNode } from 'react';
import { api } from '../lib/api';
import { useAuthStore, type User } from '../store/useAuthStore';

export function LocalSessionBridge({ children }: { children: ReactNode }) {
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      try {
        const { data } = await api.get<{ user: User }>('/auth/me');
        if (active && data?.user) {
          setUser(data.user);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      }
    }

    void hydrateSession();
    return () => {
      active = false;
    };
  }, [setUser]);

  return <>{children}</>;
}
