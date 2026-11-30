import { arSA, enUS, frFR, zhCN } from '@clerk/localizations';

const swahiliLocalization = {
  ...enUS,
  locale: 'sw-KE',
  dividerText: 'au',
  formFieldLabel__emailAddress: 'Anwani ya barua pepe',
  formFieldInputPlaceholder__emailAddress: 'Weka anwani yako ya barua pepe',
  formFieldLabel__password: 'Nenosiri',
  formFieldInputPlaceholder__password: 'Weka nenosiri lako',
  formFieldAction__forgotPassword: 'Umesahau nenosiri?',
  formButtonPrimary: 'Endelea',
  socialButtonsBlockButton: 'Endelea na {{provider|titleize}}',
  signIn: {
    ...enUS.signIn,
    start: {
      ...(enUS.signIn?.start ?? {}),
      title: 'Ingia kwenye {{applicationName}}',
      subtitle: 'Karibu tena! Tafadhali ingia ili kuendelea.',
      actionText: 'Huna akaunti?',
      actionLink: 'Jisajili',
    },
  },
  signUp: {
    ...enUS.signUp,
    start: {
      ...(enUS.signUp?.start ?? {}),
      title: 'Fungua akaunti yako',
      subtitle: 'Karibu! Jaza maelezo ili kuanza.',
      actionText: 'Tayari una akaunti?',
      actionLink: 'Ingia',
    },
  },
};

const lingalaLocalization = {
  ...frFR,
  locale: 'ln-CD',
  dividerText: 'to',
  formFieldLabel__emailAddress: 'E-mail',
  formFieldInputPlaceholder__emailAddress: 'Kotisa e-mail na yo',
  formFieldLabel__password: 'Liloba ya sekele',
  formFieldInputPlaceholder__password: 'Kotisa liloba ya sekele',
  formFieldAction__forgotPassword: 'Obosani liloba ya sekele?',
  formButtonPrimary: 'Koba',
  socialButtonsBlockButton: 'Koba na {{provider|titleize}}',
  signIn: {
    ...frFR.signIn,
    start: {
      ...(frFR.signIn?.start ?? {}),
      title: 'Kota na {{applicationName}}',
      subtitle: 'Osepelisami kozonga! Kota mpo na kokoba.',
      actionText: 'Ozali naino na konti te?',
      actionLink: 'Komikoma',
    },
  },
  signUp: {
    ...frFR.signUp,
    start: {
      ...(frFR.signUp?.start ?? {}),
      title: 'Fungola konti na yo',
      subtitle: 'Yamba! Tondisa makambo mpo na kobanda.',
      actionText: 'Ozali na konti?',
      actionLink: 'Kota',
    },
  },
};

export function getClerkLocalization(language: string) {
  const normalized = language.toLowerCase().replaceAll('_', '-');

  if (normalized.startsWith('zh')) return zhCN;

  switch (normalized.split('-')[0]) {
    case 'en':
      return enUS;
    case 'fr':
      return frFR;
    case 'sw':
      return swahiliLocalization;
    case 'ln':
      return lingalaLocalization;
    case 'ar':
      return arSA;
    default:
      return frFR;
  }
}
