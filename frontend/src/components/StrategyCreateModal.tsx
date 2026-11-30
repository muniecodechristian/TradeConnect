import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useStrategiesStore } from '../store/useStrategiesStore';

interface StrategyCreateModalProps {
  onClose: () => void;
}

export function StrategyCreateModal({ onClose }: StrategyCreateModalProps) {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const createStrategy = useStrategiesStore((state) => state.createStrategy);
  const isCreating = useStrategiesStore((state) => state.isCreating);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Le nom de la stratégie est obligatoire.');
      return;
    }
    if (trimmedName.length > 120 || description.trim().length > 2000) {
      setError('Le nom est limité à 120 caractères et la description à 2 000 caractères.');
      return;
    }

    setError('');
    try {
      await createStrategy({
        name: trimmedName,
        description: description.trim() || undefined,
      });
      onClose();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'La création a échoué.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <section
        aria-labelledby="create-strategy-title"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl sm:p-6"
        role="dialog"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">Catalogue personnel</p>
            <h2 className="mt-1 text-xl font-bold" id="create-strategy-title">Créer une stratégie</h2>
            <p className="mt-1 text-sm text-slate-400">
              Enregistre un nom et ses règles, puis sélectionne-la dans tes prochains trades.
            </p>
          </div>
          <button
            aria-label="Fermer la fenêtre"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        {!isAuthenticated ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <p className="text-sm text-amber-100">Connecte-toi pour enregistrer des stratégies dans ton compte.</p>
            <button
              className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
              onClick={() => navigate('/login')}
              type="button"
            >
              Se connecter
            </button>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
            <label className="block text-sm font-medium">
              Nom de la stratégie
              <input
                autoFocus
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                maxLength={120}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex. ICT — London reversal"
                required
                value={name}
              />
            </label>
            <label className="block text-sm font-medium">
              Description et règles
              <textarea
                className="mt-1.5 min-h-28 w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                maxLength={2000}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Décris les conditions d’entrée, de sortie et de gestion du risque."
                value={description}
              />
            </label>
            {error && <p className="text-sm text-rose-400" role="alert">{error}</p>}
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <button
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
                onClick={onClose}
                type="button"
              >
                Annuler
              </button>
              <button
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isCreating}
                type="submit"
              >
                {isCreating ? 'Enregistrement…' : 'Enregistrer la stratégie'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
