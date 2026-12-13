export const LOCALES = ['ar', 'en'] as const
export type AppLocale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: AppLocale = 'ar'

let currentLocale: AppLocale = DEFAULT_LOCALE

export function isAppLocale(value: string | undefined | null): value is AppLocale {
  return value === 'ar' || value === 'en'
}

export function getLocale(): AppLocale {
  return currentLocale
}

export function setLocale(locale: AppLocale): void {
  currentLocale = locale
}

export function localeDir(locale: AppLocale = currentLocale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr'
}

export function localeBcp47(locale: AppLocale = currentLocale): string {
  // Arabic text with Latin digits: the system never shows ٠١٢٣.
  return locale === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US'
}

export function getDateLocale(): string {
  return localeBcp47(getLocale())
}

/** Strip a leading /ar or /en segment. */
export function stripLocale(pathname: string): string {
  const match = pathname.match(/^\/(ar|en)(?=\/|$)/)
  if (!match) return pathname || '/'
  const rest = pathname.slice(match[0].length)
  return rest || '/'
}

export function getLocaleFromPath(pathname: string): AppLocale | null {
  const first = pathname.split('/').filter(Boolean)[0]
  return isAppLocale(first) ? first : null
}

export function getLocaleFromWindow(): AppLocale {
  if (typeof window === 'undefined') return getLocale()
  return getLocaleFromPath(window.location.pathname) ?? getLocale()
}

function joinPathQueryHash(path: string, search = '', hash = ''): string {
  return `${path}${search}${hash}`
}

/**
 * Prefix an app-absolute path with the locale.
 * Relative paths, external URLs, and already-localized paths are left unchanged.
 */
export function withLocale(path: string, locale: AppLocale = getLocale()): string {
  if (!path || path.startsWith('http://') || path.startsWith('https://') || path.startsWith('mailto:')) {
    return path
  }
  if (path.startsWith('#')) return path

  const hashIndex = path.indexOf('#')
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : ''
  const withoutHash = hashIndex >= 0 ? path.slice(0, hashIndex) : path
  const queryIndex = withoutHash.indexOf('?')
  const search = queryIndex >= 0 ? withoutHash.slice(queryIndex) : ''
  const pathname = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash

  if (!pathname.startsWith('/')) {
    return path
  }

  const stripped = stripLocale(pathname)
  const localized = `/${locale}${stripped === '/' ? '' : stripped}`
  return joinPathQueryHash(localized, search, hash)
}

export function switchLocaleLocation(
  pathname: string,
  search: string,
  next: AppLocale,
  hash = '',
): string {
  const rest = stripLocale(pathname)
  const path = `/${next}${rest === '/' ? '' : rest}`
  return joinPathQueryHash(path, search, hash)
}

export function localizedLoginPath(locale: AppLocale = getLocale()): string {
  return `/${locale}/login`
}

export function applyDocumentLocale(locale: AppLocale): void {
  setLocale(locale)
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale
  document.documentElement.dir = localeDir(locale)
}

export function localizedName(entity: {
  name_ar?: string | null
  name_en?: string | null
  name?: string | null
} | null | undefined): string {
  if (!entity) return '—'
  const ar = entity.name_ar?.trim()
  const en = entity.name_en?.trim()
  const fallback = entity.name?.trim()
  if (getLocale() === 'en') return en || fallback || ar || '—'
  return ar || fallback || en || '—'
}
