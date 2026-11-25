import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { languageOptions } from '../i18n';

export function LanguageSelector({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const currentLanguage = languageOptions.some(({ code }) => code === i18n.resolvedLanguage)
    ? i18n.resolvedLanguage
    : 'fr';

  return (
    <label className={`tc-language-picker ${className}`}>
      <Languages aria-hidden="true" size={15} />
      <span className="sr-only">{t('language.select')}</span>
      <select
        aria-label={t('language.select')}
        onChange={(event) => { void i18n.changeLanguage(event.target.value); }}
        value={currentLanguage}
      >
        {languageOptions.map(({ code, label }) => (
          <option key={code} value={code}>{label}</option>
        ))}
      </select>
    </label>
  );
}
