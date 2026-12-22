import { useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { DirectionProvider } from '@radix-ui/react-direction'
import { Navigate, Outlet, useLocation, useParams } from 'react-router'
import {
  applyDocumentLocale,
  DEFAULT_LOCALE,
  isAppLocale,
  localeDir,
} from '@/i18n/locale'
import { RealtimeNotificationsBridge } from '@/features/notifications/components/RealtimeNotificationsBridge'

export function LocaleLayout() {
  const { lang } = useParams()
  const location = useLocation()
  const { i18n } = useTranslation()

  const localeReady =
    isAppLocale(lang) &&
    (i18n.language === lang || i18n.language.startsWith(`${lang}-`))

  useLayoutEffect(() => {
    if (!isAppLocale(lang)) return
    applyDocumentLocale(lang)
    if (!localeReady) {
      void i18n.changeLanguage(lang)
      return
    }
    document.title = String(i18n.t('appTitle', { ns: 'common', defaultValue: 'appTitle' }))
  }, [lang, i18n, localeReady])

  if (!isAppLocale(lang)) {
    const first = location.pathname.split('/').filter(Boolean)[0] ?? ''
    const isUnknownLocale = /^[a-z]{2}$/i.test(first) && !isAppLocale(first)
    const rest = isUnknownLocale
      ? location.pathname.replace(/^\/[^/]+/, '') || '/'
      : location.pathname
    const suffix = rest === '/' ? '' : rest
    return (
      <Navigate
        to={`/${DEFAULT_LOCALE}${suffix}${location.search}${location.hash}`}
        replace
      />
    )
  }

  if (!localeReady) {
    return null
  }

  return (
    <DirectionProvider dir={localeDir(lang)}>
      {/* Outside the keyed outlet: a page change or a language switch keeps the connection. */}
      <RealtimeNotificationsBridge />
      <Outlet key={lang} />
    </DirectionProvider>
  )
}
