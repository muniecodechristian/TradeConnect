import { type FormEvent, useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { api } from '../lib/api';
import { authClient } from '../lib/authClient';
import { useAuthStore, type User } from '../store/useAuthStore';

const loginSchema = z.object({
  email: z.string().trim().email('Adresse email invalide.'),
  password: z.string().min(1, 'Le mot de passe est requis.'),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Minimum 2 caractères.').max(60, 'Maximum 60 caractères.'),
  email: z.string().trim().email('Adresse email invalide.'),
  password: z.string().min(8, 'Minimum 8 caractères.').max(128, 'Maximum 128 caractères.'),
});

export function BetterAuthForm({ isRegister }: { isRegister: boolean }) {
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');

    const parsed = isRegister
      ? registerSchema.safeParse({ name, email, password })
      : loginSchema.safeParse({ email, password });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Veuillez vérifier vos informations.');
      return;
    }

    setSubmitting(true);
    try {
      const result = isRegister
        ? await authClient.signUp.email({
          name: (parsed.data as z.infer<typeof registerSchema>).name,
          email: parsed.data.email,
          password: parsed.data.password,
        })
        : await authClient.signIn.email({
          email: parsed.data.email,
          password: parsed.data.password,
        });

      if (result.error) {
        setError(result.error.message || 'Authentification impossible.');
        return;
      }

      const { data } = await api.get<{ user: User }>('/auth/me');
      if (data?.user) {
        setUser(data.user);
      }
      navigate('/dashboard', { replace: true });
    } catch {
      setError('Erreur réseau lors de l’authentification.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setError('');
    setGoogleLoading(true);
    try {
      const callbackURL = `${window.location.origin}/dashboard`;
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL,
      });
      if (result.error) {
        setError(result.error.message || 'Connexion Google indisponible.');
      }
    } catch {
      setError('Impossible de démarrer la connexion Google.');
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="flex w-full flex-col gap-3.5 rounded-xl border border-white/10 bg-[#08090b] p-5 text-[#f1f2ef]"
      noValidate
    >
      <button
        type="button"
        disabled={googleLoading || submitting}
        onClick={() => void handleGoogleSignIn()}
        className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-white/15 bg-[#14161a] text-sm font-medium text-[#f1f2ef] transition hover:bg-[#1e2127] disabled:opacity-60 cursor-pointer"
      >
        {googleLoading ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
            />
          </svg>
        )}
        <span>Continuer avec Google</span>
      </button>

      <div className="flex items-center gap-2 text-[11px] text-[#7a7e78]">
        <span className="h-px flex-1 bg-white/10" />
        <span>ou par email</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      {isRegister && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ba-auth-name" className="text-xs font-medium text-[#a2a59f]">
            Nom d’utilisateur
          </label>
          <input
            id="ba-auth-name"
            type="text"
            autoComplete="name"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex. ChristianTrader"
            className="h-10 w-full rounded-lg border border-white/10 bg-[#191b1d] px-3 text-sm text-[#f1f2ef] outline-none focus:border-blue-500"
          />
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="ba-auth-email" className="text-xs font-medium text-[#a2a59f]">
          Adresse email
        </label>
        <input
          id="ba-auth-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@exemple.com"
          className="h-10 w-full rounded-lg border border-white/10 bg-[#191b1d] px-3 text-sm text-[#f1f2ef] outline-none focus:border-blue-500"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="ba-auth-password" className="text-xs font-medium text-[#a2a59f]">
          Mot de passe
        </label>
        <div className="relative flex items-center">
          <input
            id="ba-auth-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isRegister ? 'Minimum 8 caractères' : '••••••••'}
            className="h-10 w-full rounded-lg border border-white/10 bg-[#191b1d] pl-3 pr-10 text-sm text-[#f1f2ef] outline-none focus:border-blue-500"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            className="absolute right-2.5 text-[#a2a59f] hover:text-white"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || googleLoading}
        className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#f5f5f2] text-sm font-semibold text-[#08090b] transition hover:bg-white disabled:opacity-60 cursor-pointer"
      >
        {submitting && <Loader2 size={15} className="animate-spin" />}
        <span>{submitting ? 'Chargement...' : isRegister ? 'Créer mon compte' : 'Se connecter'}</span>
      </button>
    </form>
  );
}
