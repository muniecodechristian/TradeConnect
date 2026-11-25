import { useState, type ReactNode } from 'react';
import { useClerk } from '@clerk/react';
import { useNavigate } from 'react-router-dom';

interface SignOutButtonProps {
  ariaLabel: string;
  children: ReactNode;
  className: string;
}

export function SignOutButton({ ariaLabel, children, className }: SignOutButtonProps) {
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
