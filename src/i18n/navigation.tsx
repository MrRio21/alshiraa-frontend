import {
  forwardRef,
  type ComponentProps,
} from 'react'
import {
  Link as RouterLink,
  NavLink as RouterNavLink,
  Navigate as RouterNavigate,
  useLocation,
  useNavigate as useRouterNavigate,
  useParams,
  type NavigateOptions,
  type NavigateProps,
  type To,
} from 'react-router'
import {
  getLocale,
  isAppLocale,
  type AppLocale,
  withLocale,
} from '@/i18n/locale'

function firstPathSegment(pathname: string): string | undefined {
  return pathname.split('/').filter(Boolean)[0]
}

export function useHasLocalePrefix(): boolean {
  const { pathname } = useLocation()
  return isAppLocale(firstPathSegment(pathname))
}

export function useLocale(): AppLocale {
  const params = useParams()
  const { pathname } = useLocation()
  if (isAppLocale(params.lang)) return params.lang
  const fromPath = firstPathSegment(pathname)
  if (isAppLocale(fromPath)) return fromPath
  return getLocale()
}

function localizeTo(to: To, locale: AppLocale, hasPrefix: boolean): To {
  if (!hasPrefix) return to
  if (typeof to === 'string') return withLocale(to, locale)
  if (to && typeof to === 'object' && 'pathname' in to && to.pathname) {
    return { ...to, pathname: withLocale(to.pathname, locale) }
  }
  return to
}

export const Link = forwardRef<HTMLAnchorElement, ComponentProps<typeof RouterLink>>(
  function LocaleLink({ to, ...props }, ref) {
    const locale = useLocale()
    const hasPrefix = useHasLocalePrefix()
    return <RouterLink ref={ref} to={localizeTo(to, locale, hasPrefix)} {...props} />
  },
)

export const NavLink = forwardRef<HTMLAnchorElement, ComponentProps<typeof RouterNavLink>>(
  function LocaleNavLink({ to, ...props }, ref) {
    const locale = useLocale()
    const hasPrefix = useHasLocalePrefix()
    return <RouterNavLink ref={ref} to={localizeTo(to, locale, hasPrefix)} {...props} />
  },
)

export function Navigate({ to, ...props }: NavigateProps) {
  const locale = useLocale()
  const hasPrefix = useHasLocalePrefix()
  return <RouterNavigate to={localizeTo(to, locale, hasPrefix)} {...props} />
}

export function useLocalizedNavigate() {
  const navigate = useRouterNavigate()
  const locale = useLocale()
  const hasPrefix = useHasLocalePrefix()

  return ((to: To | number, options?: NavigateOptions) => {
    if (typeof to === 'number') {
      navigate(to)
      return
    }
    navigate(localizeTo(to, locale, hasPrefix), options)
  }) as ReturnType<typeof useRouterNavigate>
}

export const useNavigate = useLocalizedNavigate
