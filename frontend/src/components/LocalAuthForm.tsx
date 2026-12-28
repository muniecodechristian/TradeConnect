import { type FormEvent, useState } from 'react';
import axios from 'axios';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { api } from '../lib/api';
import { useAuthStore, type User } from '../store/useAuthStore';

const loginSchema = z.object({
  email: z.string().trim().email('Adresse email invalide.'),
  password: z.string().min(1, 'Le mot de passe est requis.'),
});

const registerSchema = z.object({
  username: z.string().trim().min(2, 'Minimum 2 caractères.').max(60, 'Maximum 60 caractères.'),
  email: z.string().trim().email('Adresse email invalide.'),
  password: z.string().min(8, 'Minimum 8 caractères.').max(128, 'Maximum 128 caractères.'),
});

export function LocalAuthForm({ isRegister }: { isRegister: boolean }) {
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');

    const parsed = isRegister
      ? registerSchema.safeParse({ username, email, password })
      : loginSchema.safeParse({ email, password });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Veuillez vérifier vos informations.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const { data } = await api.post<{ user: User }>(endpoint, parsed.data);
      setUser(data.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (axios.isAxiosError<{ message?: string }>(err)) {
        setError(err.response?.data?.message || 'Authentification impossible.');
      } else {
        setError('Erreur réseau lors de la connexion.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="flex w-full flex-col gap-3.5 rounded-xl border border-white/10 bg-[#08090b] p-5 text-[#f1f2ef]"
      noValidate
    >
      {isRegister && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="local-auth-username" className="text-xs font-medium text-[#a2a59f]">
            Nom d’utilisateur
          </label>
          <input
            id="local-auth-username"
            type="text"
            autoComplete="username"
            maxLength={60}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Ex. ChristianTrader"
            className="h-10 w-full rounded-lg border border-white/10 bg-[#191b1d] px-3 text-sm text-[#f1f2ef] outline-none focus:border-blue-500"
          />
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="local-auth-email" className="text-xs font-medium text-[#a2a59f]">
          Adresse email
        </label>
        <input
          id="local-auth-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@exemple.com"
          className="h-10 w-full rounded-lg border border-white/10 bg-[#191b1d] px-3 text-sm text-[#f1f2ef] outline-none focus:border-blue-500"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="local-auth-password" className="text-xs font-medium text-[#a2a59f]">
          Mot de passe
        </label>
        <div className="relative flex items-center">
          <input
            id="local-auth-password"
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
        disabled={submitting}
        className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#f5f5f2] text-sm font-semibold text-[#08090b] transition hover:bg-white disabled:opacity-60 cursor-pointer"
      >
        {submitting && <Loader2 size={15} className="animate-spin" />}
        <span>{submitting ? 'Chargement...' : isRegister ? 'Créer mon compte' : 'Se connecter'}</span>
      </button>
    </form>
  );
}
