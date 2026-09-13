import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useLogout } from '@/features/auth/hooks/useLogout'
import {
  LayoutDashboard,
  Ship,
  Users,
  Truck,
  DollarSign,
  LogOut,
  ChevronLeft,
  Menu,
  Building2,
  Anchor,
  Warehouse,
  Globe,
  UserCog,
  ShieldCheck,
} from 'lucide-react'
import { t } from '@/i18n/t'

export function Sidebar() {
  const { user, hasPermission } = useAuthStore()
  const { sidebarOpen, toggleSidebar } = useUIStore()
  const location = useLocation()
  const { mutate: handleLogout, isPending: isLoggingOut } = useLogout()

  const navItems = [
    { path: '/', label: t('الرئيسية'), icon: LayoutDashboard, requiredPermission: null },
    { path: '/shipments', label: t('جميع الشحنات'), icon: Ship, requiredPermission: 'shipments.index' },
    { path: '/shipments/my', label: t('معاملاتي'), icon: Ship, requiredPermission: 'shipments.index' },
    { path: '/clients', label: t('العملاء'), icon: Users, requiredPermission: 'clients.index' },
    { path: '/drivers', label: t('السائقين'), icon: Truck, requiredPermission: 'drivers.index' },
    { path: '/finance', label: t('المالية'), icon: DollarSign, requiredPermission: 'finance.index' },
    { path: '/suppliers', label: t('الموردون'), icon: Building2, requiredPermission: 'suppliers.index' },
    { path: '/ports', label: t('الموانئ'), icon: Anchor, requiredPermission: 'ports.index' },
    { path: '/terminals', label: t('المحطات'), icon: Warehouse, requiredPermission: 'terminals.index' },
    { path: '/shipping-lines', label: t('شركات الشحن'), icon: Globe, requiredPermission: 'shipping-lines.index' },
    { path: '/users', label: t('المستخدمون'), icon: UserCog, requiredPermission: 'users.view' },
    { path: '/roles', label: t('الأدوار'), icon: ShieldCheck, requiredPermission: 'roles.view' },
  ]

  const filteredNav = navItems.filter((item) => {
    if (!item.requiredPermission) return true
    return hasPermission(item.requiredPermission)
  })

  return (
    <aside
      className={`bg-white border-l border-gray-200 transition-all duration-300 flex flex-col ${sidebarOpen ? 'w-64' : 'w-16'}`}
    >
      <div className="p-4 flex items-center justify-between border-b">
        <h2 className={`font-bold text-lg text-primary ${!sidebarOpen && 'hidden'}`}>
          GSL ERP
        </h2>
        <button
          type="button"
          onClick={toggleSidebar}
          className="p-1 hover:bg-gray-100 rounded"
        >
          {sidebarOpen ? (
            <ChevronLeft className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      <nav className="mt-4 space-y-1 px-2 flex-1">
        {filteredNav.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
              location.pathname === item.path
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            {sidebarOpen && <span className="text-sm">{t(item.label)}</span>}
          </Link>
        ))}
      </nav>

      <div className="p-4 border-t">
        <div className={`mb-3 ${!sidebarOpen && 'hidden'}`}>
          <p className="text-sm font-medium">{user?.name}</p>
          <p className="text-xs text-gray-500">
            {user?.roles?.length ? user.roles.join(', ') : '—'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleLogout()}
          disabled={isLoggingOut}
          className="flex items-center gap-2 text-red-600 hover:text-red-700 w-full px-3 py-2 rounded-md hover:bg-red-50 transition-colors disabled:opacity-50"
        >
          <LogOut className="h-5 w-5" />
          {sidebarOpen && (
            <span className="text-sm">
              {isLoggingOut ? t('جارٍ الخروج...') : t('تسجيل الخروج')}
            </span>
          )}
        </button>
      </div>
    </aside>
  )
}
