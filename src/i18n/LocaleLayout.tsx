import { useLayoutEffect } from 'react'
import { DirectionProvider } from '@radix-ui/react-direction'
import { Navigate, Outlet, useLocation, useParams } from 'react-router'
import i18n from '@/i18n/config'
import {
  applyDocumentLocale,
  DEFAULT_LOCALE,
  isAppLocale,
  localeDir,
} from '@/i18n/locale'
import { t } from '@/i18n/t'

export function LocaleLayout() {
  const { lang } = useParams()
  const location = useLocation()

  useLayoutEffect(() => {
    if (!isAppLocale(lang)) return
    applyDocumentLocale(lang)
    void i18n.changeLanguage(lang).then(() => {
      document.title = t('appTitle', { ns: 'common' })
    })
  }, [lang])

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

  return (
    <DirectionProvider dir={localeDir(lang)}>
      <Outlet key={lang} />
    </DirectionProvider>
  )
}
