import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LogOut, Home, ChevronDown } from 'lucide-react'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { SUPER_ROLES, useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useLogout } from '@/features/auth/hooks/useLogout'
import {
  getModuleIdFromPath,
  getModuleNav,
  filterNavItemsByPermission,
  type ModuleNavItem,
} from '@/config/moduleNavigation'
import { NavItemBadge } from './NavItemBadge'
import { hasPrivilegedRole } from '@/lib/roles'
import { isAccountsDepartmentOnlyUser } from '@/features/departments/utils/accountsSession'
import { isTransportDepartmentOnlyUser } from '@/features/transport/utils/transportSession'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { getDepartmentDisplayName } from '@/features/departments/utils/departmentLabels'
import { useIsOnlyYard } from '@/features/yards/hooks/useCurrentYard'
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
  const hasOneYard = useIsOnlyYard(isSessionReady && moduleNav?.id === 'yards' && hasPermission('yards.index'))
  const visibleItems =
    isSessionReady && moduleNav
      ? filterNavItemsByPermission(moduleNav.items, hasPermission, hasAnyPermission, {
          hideMyShipmentsForAccounts: isAccountsDepartmentOnlyUser(user),
          hideClearanceForTransport: isTransportDepartmentOnlyUser(user),
          hideMyShipmentsForPrivileged: hasPrivilegedRole(user),
          hideForSuperRoles: hasRole([...SUPER_ROLES]),
          hasOneYard,
        })
      : []

  const handleNavigate = () => {
    closeSidebar()
  }

  const drawerHidden = !isDesktop && !sidebarOpen

  return (
    <aside
      className={cn(
        'fixed start-0 top-0 z-50 flex h-screen w-64 flex-col overflow-hidden bg-navy-700 transition-transform duration-300 xl:z-30',
        sidebarOpen
          ? 'translate-x-0'
          : 'max-xl:ltr:-translate-x-full max-xl:rtl:translate-x-full',
      )}
      aria-hidden={drawerHidden || undefined}
      inert={drawerHidden || undefined}
    >
      <div className="relative flex-shrink-0 border-b border-white/10 px-5 py-5">
        <BrandLogo tone="reversed" className="w-44" />
        <p className="mt-2 text-[11px] tracking-wide text-brand-silver">
          {t('brandTagline')}
        </p>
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
                ? 'border-s-2 border-brand-red bg-white/10 font-medium text-white'
                : 'text-brand-silver hover:bg-white/5 hover:text-white',
            )
          }
        >
          <Home className="h-4 w-4 flex-shrink-0" />
          {t('home')}
        </NavLink>

        {moduleNav && visibleItems.length > 0 && (
          <div>
            <p className="section-label px-3 py-2 text-brand-silver/60">{tNav(moduleNav.title)}</p>
            {visibleItems.map((item) => {
              const Icon = item.icon
              if (item.children) {
                return (
                  <NavGroup key={item.path} item={item} label={tNav(item.label)} pathname={location.pathname} onNavigate={handleNavigate} renderLabel={tNav} />
                )
              }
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
                        ? 'border-s-2 border-brand-red bg-white/10 font-medium text-white'
                        : 'text-brand-silver hover:bg-white/5 hover:text-white',
                    )
                  }
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  <span className="flex-1">{tNav(item.label)}</span>
                  {item.badge && <NavItemBadge badge={item.badge} />}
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
            <p className="truncate text-xs text-brand-silver/80">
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

interface NavGroupProps {
  item: ModuleNavItem
  label: string
  pathname: string
  onNavigate: () => void
  renderLabel: (key: string) => string
}

/** A collapsible sidebar group; open while one of its pages is active, unless it is a dropdown. */
function NavGroup({ item, label, pathname, onNavigate, renderLabel }: NavGroupProps) {
  const children = item.children ?? []
  const current = children.find((child) => pathname.replace(/^\/(ar|en)(?=\/|$)/, '').startsWith(child.path))
  const active = Boolean(current)
  const [open, setOpen] = useState(active && !item.dropdown)
  const Icon = item.icon
  const expanded = open || (active && !item.dropdown)

  const handlePick = () => {
    if (item.dropdown) setOpen(false)
    onNavigate()
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-150',
          active ? 'font-medium text-white' : 'text-brand-silver hover:bg-white/5 hover:text-white',
          active && !expanded && 'border-s-2 border-brand-red bg-white/10',
        )}
      >
        <Icon className="h-4 w-4 flex-shrink-0" />
        <span className="min-w-0 flex-1 text-start">
          {label}
          {current && !expanded ? (
            <span className="block truncate text-xs font-normal text-brand-silver">{renderLabel(current.label)}</span>
          ) : null}
        </span>
        <ChevronDown className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')} />
      </button>
      {expanded ? (
        <div className="ms-4 border-s border-white/10 ps-2">
          {children.map((child) => {
            const ChildIcon = child.icon
            return (
              <NavLink
                key={child.path}
                to={child.path}
                onClick={handlePick}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all duration-150',
                    isActive ? 'bg-white/10 font-medium text-white' : 'text-brand-silver hover:bg-white/5 hover:text-white',
                  )
                }
              >
                <ChildIcon className="h-4 w-4 flex-shrink-0" />
                {renderLabel(child.label)}
              </NavLink>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
