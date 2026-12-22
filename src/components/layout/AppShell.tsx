import { Suspense, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Menu } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { BreadcrumbNav } from './BreadcrumbNav'
import { AppHeader } from './AppHeader'
import { PrintableReceipt } from '@/components/shared/PrintableReceipt'
import { useUIStore } from '@/store/uiStore'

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
        <AppHeader
          leading={
            <>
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
            </>
          }
        />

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
