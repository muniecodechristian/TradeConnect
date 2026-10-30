import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Sparkles, Lock, Mail, User as UserIcon, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

export function AuthPage() {
  const navigate = useNavigate();
  const { login, register, isLoading } = useAuthStore();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (isRegisterMode) {
        await register(email, password, displayName);
      } else {
        await login(email, password);
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Identifiants invalides');
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    try {
      // Auto-register/login demo user
      try {
        await login('demo@tradeconnect.com', 'password123');
      } catch {
        await register('demo@tradeconnect.com', 'password123', 'Jean Dupont');
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la connexion démo');
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark">
            <Activity size={22} strokeWidth={2.5} />
          </span>
          <span className="brand-title">
            trade<span className="brand-light">connect</span>
          </span>
        </div>

        <div className="auth-header">
          <h1>{isRegisterMode ? 'Créer votre compte Trader' : 'Bon retour parmi nous'}</h1>
          <p>
            {isRegisterMode
              ? 'Rejoignez TradeConnect et bénéficiez de 3 analyses psychologiques offertes.'
              : 'Accédez à votre journal intelligent et à votre coach IA.'}
          </p>
        </div>

        {error && (
          <div className="error-banner">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {isRegisterMode && (
            <div className="form-group">
              <label>Nom ou Pseudo Trader</label>
              <div className="input-with-icon">
                <UserIcon size={16} />
                <input
                  type="text"
                  required
                  placeholder="Jean Dupont"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label>Adresse Email</label>
            <div className="input-with-icon">
              <Mail size={16} />
              <input
                type="email"
                required
                placeholder="trader@tradeconnect.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Mot de passe</label>
            <div className="input-with-icon">
              <Lock size={16} />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="primary-button auth-submit-btn" disabled={isLoading}>
            {isLoading ? 'Chargement...' : isRegisterMode ? 'Créer mon compte' : 'Se connecter'}{' '}
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="auth-divider">
          <span>OU</span>
        </div>

        <button
          type="button"
          className="demo-login-btn"
          onClick={handleDemoLogin}
          disabled={isLoading}
        >
          <Sparkles size={16} className="text-amber" />
          <span>Accès Démo 1-Clic (Jean Dupont)</span>
        </button>

        <div className="auth-switch-mode">
          {isRegisterMode ? (
            <p>
              Vous avez déjà un compte ?{' '}
              <button type="button" onClick={() => setIsRegisterMode(false)}>
                Se connecter
              </button>
            </p>
          ) : (
            <p>
              Nouveau sur TradeConnect ?{' '}
              <button type="button" onClick={() => setIsRegisterMode(true)}>
                Créer un compte gratuit
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
