import { useEffect } from 'react';
import {
  Globe,
  TrendingUp,
  Percent,
  Calendar,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useMacroStore } from '../store/useMacroStore';

export function MacroHubSection() {
  const { rates, calendar, isLoading, error, fetchMacroOverview } = useMacroStore();

  useEffect(() => {
    fetchMacroOverview();
  }, [fetchMacroOverview]);

  return (
    <div className="macro-hub-container">
      <div className="macro-header">
        <div>
          <h2>Hub Macroéconomique & Fondamental</h2>
          <p>
            Données de marché directes (FRED & Finnhub) pour préparer vos sessions sans quitter l'écosystème.
          </p>
        </div>
        <button
          type="button"
          className="icon-button refresh-macro-btn"
          onClick={() => fetchMacroOverview()}
          disabled={isLoading}
          title="Actualiser les données macro"
        >
          <RefreshCw size={15} className={isLoading ? 'spinning' : ''} />
          <span>Actualiser</span>
        </button>
      </div>

      {error && (
        <div className="error-banner">
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* FRED Rates Grid */}
      <div className="macro-rates-grid">
        <article className="macro-card">
          <div className="macro-card-top">
            <span>Taux Directeur Fed (Fed Funds)</span>
            <span className="macro-icon"><Percent size={16} /></span>
          </div>
          <strong className="macro-rate-value">
            {rates ? `${rates.fedFundsRate.toFixed(2)}%` : '5.33%'}
          </strong>
          <div className="macro-card-foot">
            <span className="badge-fed">FRED · St. Louis Fed</span>
            <span className="neutral-hint">Taux cible interbancaire</span>
          </div>
        </article>

        <article className="macro-card">
          <div className="macro-card-top">
            <span>Rendement US 10 Ans (US10Y)</span>
            <span className="macro-icon"><TrendingUp size={16} /></span>
          </div>
          <strong className="macro-rate-value">
            {rates ? `${rates.us10yYield.toFixed(2)}%` : '4.28%'}
          </strong>
          <div className="macro-card-foot">
            <span className="badge-fed">Bons du Trésor US</span>
            <span className="neutral-hint">Benchmark obligataire mondial</span>
          </div>
        </article>

        <article className="macro-card">
          <div className="macro-card-top">
            <span>Rendement US 2 Ans (US02Y)</span>
            <span className="macro-icon"><TrendingUp size={16} /></span>
          </div>
          <strong className="macro-rate-value">
            {rates ? `${rates.us02yYield.toFixed(2)}%` : '4.15%'}
          </strong>
          <div className="macro-card-foot">
            <span className="badge-fed">Bons du Trésor US</span>
            <span className="neutral-hint">Sensibilité aux taux courts</span>
          </div>
        </article>

        <article className={`macro-card ${rates?.yieldCurveInversion ? 'curve-inverted' : ''}`}>
          <div className="macro-card-top">
            <span>Courbe des Taux (2Y vs 10Y)</span>
            <span className="macro-icon"><Globe size={16} /></span>
          </div>
          <strong className="macro-rate-value">
            {rates?.yieldCurveInversion ? 'Inversée (Alerte)' : 'Normale (+0.13%)'}
          </strong>
          <div className="macro-card-foot">
            <span className={rates?.yieldCurveInversion ? 'badge-alert' : 'badge-normal'}>
              {rates?.yieldCurveInversion ? 'Signal Récession' : 'Spread Positif'}
            </span>
            <span className="neutral-hint">Différentiel 10Y - 2Y</span>
          </div>
        </article>
      </div>

      {/* Finnhub Live Economic Calendar */}
      <div className="panel economic-calendar-panel">
        <div className="panel-heading">
          <div>
            <h3>Calendrier Économique Mondial en Direct</h3>
            <p>Impact sur Forex (EURUSD, GBPUSD), Or (XAUUSD) et Indices (NAS100, US30)</p>
          </div>
          <div className="calendar-legend">
            <span className="legend-tag high">● Élevé (High Impact)</span>
            <span className="legend-tag med">● Moyen (Medium)</span>
          </div>
        </div>

        <div className="calendar-table">
          <div className="calendar-row cal-header">
            <span>HEURE / DATE</span>
            <span>DEVISE</span>
            <span>ÉVÉNEMENT FONDAMENTAL</span>
            <span>IMPACT</span>
            <span>RÉEL</span>
            <span>PRÉVISION</span>
            <span>PRÉCÉDENT</span>
          </div>

          {calendar.length === 0 ? (
            <div className="empty-calendar-state">
              <Calendar size={28} />
              <p>Chargement des annonces économiques...</p>
            </div>
          ) : (
            calendar.map((event, index) => {
              const eventDate = new Date(event.date);
              const timeStr = eventDate.toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
              });
              const dateStr = eventDate.toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: 'short',
              });

              return (
                <div className="calendar-row" key={event.id || `${event.title}-${index}`}>
                  <span className="cal-time">
                    <strong>{timeStr}</strong> <small>{dateStr}</small>
                  </span>
                  <span className="cal-country">
                    <span className="country-flag-chip">{event.country}</span>
                  </span>
                  <span className="cal-title">
                    <strong>{event.title}</strong>
                  </span>
                  <span className="cal-impact">
                    <span className={`impact-badge ${event.impact}`}>
                      {event.impact === 'high' ? 'HIGH' : event.impact === 'medium' ? 'MED' : 'LOW'}
                    </span>
                  </span>
                  <span className="cal-actual">
                    {event.actual !== null && event.actual !== undefined
                      ? `${event.actual} ${event.unit || ''}`
                      : '—'}
                  </span>
                  <span className="cal-estimate">
                    {event.estimate !== null && event.estimate !== undefined
                      ? `${event.estimate} ${event.unit || ''}`
                      : '—'}
                  </span>
                  <span className="cal-previous">
                    {event.previous !== null && event.previous !== undefined
                      ? `${event.previous} ${event.unit || ''}`
                      : '—'}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
