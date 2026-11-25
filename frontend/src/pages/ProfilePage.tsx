import { useAuthStore } from '../store/useAuthStore';
import { SignOutButton } from '../components/SignOutButton';
import { LogOut } from 'lucide-react';

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);

  return (
    <section aria-labelledby="profile-title" className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">TradeConnect</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-100" id="profile-title">Mon profil</h1>
        <p className="mt-2 text-sm text-slate-400">Informations synchronisées avec votre compte sécurisé.</p>
      </header>

      {isLoading && !user ? (
        <p aria-live="polite" className="text-sm text-slate-300" role="status">Chargement du profil…</p>
      ) : error && !user ? (
        <p className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200" role="alert">
          Le profil n’est pas disponible : {error}
        </p>
      ) : user ? (
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 shadow-xl">
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="grid h-14 w-14 place-items-center rounded-full bg-emerald-300/10 text-xl font-semibold text-emerald-200"
            >
              {user.displayName.trim().charAt(0).toUpperCase() || 'T'}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-slate-100">{user.displayName}</h2>
              <p className="break-all text-sm text-slate-400">{user.email}</p>
            </div>
          </div>
          <dl className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Forfait</dt>
              <dd className="mt-1 font-medium capitalize text-slate-200">{user.plan}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Crédits</dt>
              <dd className="mt-1 font-medium text-slate-200">{user.credits}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Configuration</dt>
              <dd className="mt-1 font-medium text-slate-200">
                {user.onboardingCompleted ? 'Terminée' : 'À compléter'}
              </dd>
            </div>
          </dl>
          <div className="mt-6 border-t border-white/10 pt-5">
            <SignOutButton
              ariaLabel="Se déconnecter"
              className="inline-flex items-center gap-2 rounded-lg border border-rose-400/30 px-4 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-400/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut aria-hidden="true" size={16} />
              <span>Se déconnecter</span>
            </SignOutButton>
          </div>
        </article>
      ) : (
        <p className="rounded-xl border border-white/10 bg-slate-900/70 p-4 text-sm text-slate-300">
          Connectez-vous pour afficher votre profil.
        </p>
      )}
    </section>
  );
}
