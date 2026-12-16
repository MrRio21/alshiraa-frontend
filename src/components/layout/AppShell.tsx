import { Suspense, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Menu, Search } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { BreadcrumbNav } from './BreadcrumbNav'
import { PrintableReceipt } from '@/components/shared/PrintableReceipt'
import { NotificationBell } from '@/features/notifications/components/NotificationBell'
import { Can } from '@/components/shared/Can'
import { ManagementSearch } from '@/features/management/components/search/ManagementSearch'
import { MANAGEMENT_SEARCH_USE } from '@/features/management/constants/permissions'
import { useUIStore } from '@/store/uiStore'
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher'

export function AppShell() {
  const { t, i18n } = useTranslation('shell')
  const sidebarOpen = useUIStore((state) => state.sidebarOpen)
  const toggleSidebar = useUIStore((state) => state.toggleSidebar)
  const closeSidebar = useUIStore((state) => state.closeSidebar)

  useEffect(() => {
    if (!sidebarOpen) return

    const desktopQuery = window.matchMedia('(min-width: 1280px)')

    const syncBodyScroll = () => {
      document.body.style.overflow = desktopQuery.matches ? '' : 'hidden'
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !desktopQuery.matches) {
        closeSidebar()
      }
    }

    syncBodyScroll()
    desktopQuery.addEventListener('change', syncBodyScroll)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      desktopQuery.removeEventListener('change', syncBodyScroll)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [sidebarOpen, closeSidebar])

  return (
    <div className="min-h-screen bg-navy-50">
      <Sidebar />

      {sidebarOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/40 xl:hidden"
          aria-label={t('closeMenu')}
          onClick={closeSidebar}
        />
      ) : null}

      <div className="min-w-0 xl:ms-64">
        <header className="sticky top-0 z-20 flex h-14 min-w-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/80 px-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              className="btn-ghost shrink-0 p-2 xl:hidden"
              aria-label={t('menu')}
              aria-expanded={sidebarOpen}
              onClick={toggleSidebar}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1 overflow-hidden">
              <BreadcrumbNav />
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <Can
              permission={MANAGEMENT_SEARCH_USE}
              fallback={
                <button
                  type="button"
                  className="btn-ghost btn-sm gap-2 px-2 sm:px-3"
                  aria-label={t('quickSearch')}
                >
                  <Search className="h-4 w-4" />
                  <span className="hidden text-xs text-slate-400 sm:inline">{t('quickSearch')}</span>
                  <kbd className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-400 md:inline">
                    ⌘K
                  </kbd>
                </button>
              }
            >
              <ManagementSearch variant="header" />
            </Can>
            <NotificationBell />
          </div>
        </header>

        <main className="min-w-0 p-4 animate-fade-in sm:p-6">
          <Suspense fallback={<PageLoadingFallback />}>
            <Outlet key={i18n.language} />
          </Suspense>
        </main>
      </div>

      <PrintableReceipt />
    </div>
  )
}

/** Shown while a lazily loaded page's code downloads. */
function PageLoadingFallback() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-7 w-48 animate-pulse rounded-lg bg-slate-100" />
      <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
    </div>
  )
}
