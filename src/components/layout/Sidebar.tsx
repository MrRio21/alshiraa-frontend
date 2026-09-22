import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Ship, LogOut, Home } from 'lucide-react'
import { SUPER_ROLES, useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useLogout } from '@/features/auth/hooks/useLogout'
import {
  getModuleIdFromPath,
  getModuleNav,
  filterNavItemsByPermission,
} from '@/config/moduleNavigation'
import {
  canShowRepresentativeQueue,
  hasRepresentativeQueuePrivilegedRole,
  isRepresentativeDepartmentOnlyUser,
} from '@/features/shipments/utils/representativeQueue'
import { isAccountsDepartmentOnlyUser } from '@/features/finance/utils/accountsSession'
import { isTransportDepartmentOnlyUser } from '@/features/transport/utils/transportSession'
import { isFollowUpDepartmentOnlyUser } from '@/features/shipments/utils/shipmentDepartmentSession'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { getDepartmentDisplayName } from '@/features/departments/utils/departmentLabels'
import { cn } from '@/lib/utils'

export function Sidebar() {
  const { t } = useTranslation('shell')
  const { t: tNav } = useTranslation('nav')
  const location = useLocation()
  const { user, hasPermission, hasAnyPermission, hasRole, isSessionReady } = useAuthStore()
  const { mutate: signOut, isPending: isLoggingOut } = useLogout()
  const currentModule = useUIStore((state) => state.currentModule)
  const setCurrentModule = useUIStore((state) => state.setCurrentModule)
  const sidebarOpen = useUIStore((state) => state.sidebarOpen)
  const closeSidebar = useUIStore((state) => state.closeSidebar)
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches,
  )

  useEffect(() => {
    const fromPath = getModuleIdFromPath(location.pathname)
    if (fromPath) {
      setCurrentModule(fromPath)
    }
  }, [location.pathname, setCurrentModule])

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1280px)')
    const onChange = () => setIsDesktop(query.matches)
    onChange()
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const moduleNav = getModuleNav(currentModule)
  const visibleItems =
    isSessionReady && moduleNav
      ? filterNavItemsByPermission(moduleNav.items, hasPermission, hasAnyPermission, {
          canAccessRepresentativeQueue: canShowRepresentativeQueue(user, hasPermission),
          hideMyShipmentsForRepresentative: isRepresentativeDepartmentOnlyUser(user),
          hideMyShipmentsForAccounts: isAccountsDepartmentOnlyUser(user),
          hideClearanceForTransport: isTransportDepartmentOnlyUser(user),
          hideMyShipmentsForPrivileged: hasRepresentativeQueuePrivilegedRole(user),
          hideForSuperRoles: hasRole([...SUPER_ROLES]),
          hideFromFollowUpDepartment: isFollowUpDepartmentOnlyUser(user),
          hideMasterDataFromRepresentative: isRepresentativeDepartmentOnlyUser(user),
        })
      : []

  const handleNavigate = () => {
    closeSidebar()
  }

  const drawerHidden = !isDesktop && !sidebarOpen

  return (
    <aside
      className={cn(
        'fixed start-0 top-0 z-50 flex h-screen w-64 flex-col overflow-hidden bg-[#0f2044] transition-transform duration-300 xl:z-30',
        sidebarOpen
          ? 'translate-x-0'
          : 'max-xl:ltr:-translate-x-full max-xl:rtl:translate-x-full',
      )}
      aria-hidden={drawerHidden || undefined}
      inert={drawerHidden || undefined}
    >
      <div className="flex-shrink-0 border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10">
            <Ship className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-none text-white">GSL ERP</h1>
            <p className="mt-0.5 text-xs text-white/60">Global Sail Logistics</p>
          </div>
        </div>
      </div>

      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        <NavLink
          to="/"
          end
          onClick={() => {
            setCurrentModule('dashboard')
            handleNavigate()
          }}
          className={({ isActive }) =>
            cn(
              'mb-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-150',
              isActive
                ? 'border border-white/10 bg-white/10 font-medium text-white'
                : 'text-blue-200/70 hover:bg-white/5 hover:text-white',
            )
          }
        >
          <Home className="h-4 w-4 flex-shrink-0" />
          {t('home')}
        </NavLink>

        {moduleNav && visibleItems.length > 0 && (
          <div>
            <p className="section-label px-3 py-2 text-blue-300/40">{tNav(moduleNav.title)}</p>
            {visibleItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === moduleNav.homeRoute}
                  onClick={handleNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-150',
                      isActive
                        ? 'border border-white/10 bg-white/10 font-medium text-white'
                        : 'text-blue-200/70 hover:bg-white/5 hover:text-white',
                    )
                  }
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  {tNav(item.label)}
                </NavLink>
              )
            })}
          </div>
        )}
      </nav>

      <div className="shrink-0 border-t border-white/10 px-3 py-4">
        <NavLink
          to="/profile"
          onClick={handleNavigate}
          className="mb-2 flex w-full min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/5"
        >
          <UserAvatar
            name={user?.name}
            imageUrl={user?.profile_image_url}
            size="sm"
            className="shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user?.name}</p>
            <p className="truncate text-xs text-blue-300/50">
              {getDepartmentDisplayName(user?.department)}
            </p>
          </div>
        </NavLink>
        <button
          type="button"
          onClick={() => signOut()}
          disabled={isLoggingOut}
          className="flex w-full items-center gap-3 rounded-xl bg-transparent px-3 py-2.5 text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className="px-1">{isLoggingOut ? t('loggingOut') : t('logout')}</span>
        </button>
      </div>
    </aside>
  )
}
