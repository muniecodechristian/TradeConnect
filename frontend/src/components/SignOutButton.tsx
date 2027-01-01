import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { authClient } from '../lib/authClient';
import { backtestQueryKeys } from '../lib/backtestQueries';
import { useAuthStore } from '../store/useAuthStore';

interface SignOutButtonProps {
  ariaLabel: string;
  children: ReactNode;
  className: string;
}

export function SignOutButton({ ariaLabel, children, className }: SignOutButtonProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await authClient.signOut();
    } catch {
      // Clear local state even if network fails
    } finally {
      queryClient.removeQueries({ queryKey: backtestQueryKeys.root });
      setUser(null);
      setIsSigningOut(false);
      navigate('/', { replace: true });
    }
  }

  return (
    <button
      aria-label={ariaLabel}
      aria-busy={isSigningOut}
      className={className}
      disabled={isSigningOut}
      onClick={() => void handleSignOut()}
      title={ariaLabel}
      type="button"
    >
      {children}
    </button>
  );
}
