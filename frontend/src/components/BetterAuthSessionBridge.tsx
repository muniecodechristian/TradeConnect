import { useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useSession } from '../lib/authClient';
import { backtestQueryKeys } from '../lib/backtestQueries';
import { useAuthStore, type User } from '../store/useAuthStore';

export function BetterAuthSessionBridge({ children }: { children: ReactNode }) {
  const { data: sessionData, isPending } = useSession();
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const previousUserId = useAuthStore((state) => state.user?.id);

  useEffect(() => {
    if (isPending) return;

    let active = true;
    const authUserId = sessionData?.user?.id;

    if (!authUserId) {
      if (previousUserId) {
        queryClient.removeQueries({ queryKey: backtestQueryKeys.root });
      }
      setUser(null);
      return;
    }

    async function hydrateBusinessProfile() {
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

    void hydrateBusinessProfile();
    return () => {
      active = false;
    };
  }, [isPending, previousUserId, queryClient, sessionData?.user?.id, setUser]);

  return <>{children}</>;
}
