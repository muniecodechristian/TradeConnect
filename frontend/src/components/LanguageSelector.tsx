import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { languageOptions } from '../i18n';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

export function LanguageSelector({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const currentLanguage = languageOptions.some(({ code }) => code === i18n.resolvedLanguage)
    ? i18n.resolvedLanguage
    : 'fr';

  return (
    <div className={`tc-language-picker ${className}`}>
      <Languages aria-hidden="true" size={15} />
      <span className="sr-only">{t('language.select')}</span>
      <Select
        onValueChange={(language) => { void i18n.changeLanguage(language); }}
        value={currentLanguage}
      >
        <SelectTrigger aria-label={t('language.select')} className="tc-language-picker-trigger">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {languageOptions.map(({ code, label }) => (
            <SelectItem key={code} value={code}>{label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
