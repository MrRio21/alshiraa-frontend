import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Can } from '@/components/shared/Can'
import { NotificationBell } from '@/features/notifications/components/NotificationBell'
import { ManagementSearch } from '@/features/management/components/search/ManagementSearch'
import { MANAGEMENT_SEARCH_USE } from '@/features/management/constants/permissions'
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher'

interface AppHeaderProps {
  /** The start side: the menu button and breadcrumb in the shell, the logo on the home page. */
  leading: ReactNode
  /** Extra controls after the bell (the home page's user and sign-out, it has no sidebar). */
  trailing?: ReactNode
  className?: string
}

/** The top bar of every signed-in page: language, quick search and notifications. */
export function AppHeader({ leading, trailing, className }: AppHeaderProps) {
  const { t } = useTranslation('shell')

  return (
    <header
      className={cn(
        'sticky top-0 z-20 flex h-14 min-w-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/80 px-3 backdrop-blur-md sm:px-6',
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">{leading}</div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <LanguageSwitcher />
        <Can
          permission={MANAGEMENT_SEARCH_USE}
          fallback={
            <button type="button" className="btn-ghost btn-sm gap-2 px-2 sm:px-3" aria-label={t('quickSearch')}>
              <Search className="h-4 w-4" />
              <span className="hidden text-xs text-slate-400 sm:inline">{t('quickSearch')}</span>
              <kbd className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-400 md:inline">⌘K</kbd>
            </button>
          }
        >
          <ManagementSearch variant="header" />
        </Can>
        <NotificationBell />
        {trailing}
      </div>
    </header>
  )
}
