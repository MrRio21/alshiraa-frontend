import { useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { switchLocaleLocation, type AppLocale } from '@/i18n/locale'
import { useLocale } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

const OPTIONS: { id: AppLocale; labelKey: 'arabic' | 'english' }[] = [
  { id: 'ar', labelKey: 'arabic' },
  { id: 'en', labelKey: 'english' },
]

export function LanguageSwitcher({ className }: { className?: string }) {
  const locale = useLocale()
  const location = useLocation()
  const navigate = useNavigate()
  const { t } = useTranslation('common')

  const switchTo = (next: AppLocale) => {
    if (next === locale) return
    navigate(switchLocaleLocation(location.pathname, location.search, next, location.hash), {
      replace: true,
    })
  }

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs',
        className,
      )}
      role="group"
      aria-label={t('language')}
    >
      {OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => switchTo(option.id)}
          className={cn(
            'rounded-md px-2 py-1 font-medium transition-colors',
            locale === option.id
              ? 'bg-navy-700 text-white'
              : 'text-slate-500 hover:text-slate-800',
          )}
        >
          {t(option.labelKey)}
        </button>
      ))}
    </div>
  )
}
