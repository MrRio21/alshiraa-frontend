import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { DEFAULT_LOCALE } from '@/i18n/locale'
import arCommon from '@/locales/ar/common.json'
import enCommon from '@/locales/en/common.json'
import arShell from '@/locales/ar/shell.json'
import enShell from '@/locales/en/shell.json'
import arNav from '@/locales/ar/nav.json'
import enNav from '@/locales/en/nav.json'
import arAuth from '@/locales/ar/auth.json'
import enAuth from '@/locales/en/auth.json'
import arDashboard from '@/locales/ar/dashboard.json'
import enDashboard from '@/locales/en/dashboard.json'
import arTranslation from '@/locales/ar/translation.json'
import enTranslation from '@/locales/en/translation.json'

void i18n.use(initReactI18next).init({
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: ['ar', 'en'],
  defaultNS: 'translation',
  ns: ['translation', 'common', 'shell', 'nav', 'auth', 'dashboard'],
  resources: {
    ar: {
      translation: arTranslation,
      common: arCommon,
      shell: arShell,
      nav: arNav,
      auth: arAuth,
      dashboard: arDashboard,
    },
    en: {
      translation: enTranslation,
      common: enCommon,
      shell: enShell,
      nav: enNav,
      auth: enAuth,
      dashboard: enDashboard,
    },
  },
  interpolation: { escapeValue: false },
  returnNull: false,
  returnEmptyString: false,
})

export default i18n
