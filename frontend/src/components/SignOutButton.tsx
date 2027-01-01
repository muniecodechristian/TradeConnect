import { useState, type ReactNode } from 'react';
import { useClerk } from '@clerk/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { isClerkAuthEnabled } from '../lib/authMode';
import { backtestQueryKeys } from '../lib/backtestQueries';
import { useAuthStore } from '../store/useAuthStore';

interface SignOutButtonProps {
  ariaLabel: string;
  children: ReactNode;
  className: string;
}

function ClerkSignOutButton({ ariaLabel, children, className }: SignOutButtonProps) {
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    if (isSigningOut) return;

    setIsSigningOut(true);
    setError(null);
    try {
      await signOut();
      navigate('/', { replace: true });
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : 'La déconnexion a échoué.');
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-end">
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
      {error && <span className="mt-1 max-w-xs text-xs text-rose-300" role="alert">{error}</span>}
    </div>
  );
}

function LocalSignOutButton({ ariaLabel, children, className }: SignOutButtonProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local state even if network fails
    } finally {
      void queryClient.removeQueries({ queryKey: backtestQueryKeys.root });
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

export function SignOutButton(props: SignOutButtonProps) {
  return isClerkAuthEnabled
    ? <ClerkSignOutButton {...props} />
    : <LocalSignOutButton {...props} />;
}
