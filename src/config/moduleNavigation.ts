import type { LucideIcon } from 'lucide-react'
import {
  Ship,
  Anchor,
  Warehouse,
  Users,
  Building2,
  UserCheck,
  GitBranch,
  ClipboardList,
  ClipboardCheck,
  Truck,
  Wallet,
  Settings,
  CheckSquare,
  UserCog,
  ShieldCheck,
  KeyRound,
  LayoutDashboard,
  ListTodo,
  Globe,
  MapPin,
  Route,
  FileText,
  Receipt,
  Tags,
  BarChart3,
  BookOpen,
  Landmark,
  Gauge,
  AlertTriangle,
  ScrollText,
} from 'lucide-react'
import {
  MANAGEMENT_DASHBOARD_VIEW,
  MANAGEMENT_EXCEPTIONS_VIEW,
  MANAGEMENT_WORKLOADS_VIEW,
  MANAGEMENT_AUDIT_VIEW,
  MANAGEMENT_ACCESS_CONTROL_VIEW,
} from '@/features/management/constants/permissions'

export interface ModuleNavItem {
  path: string
  label: string
  icon: LucideIcon
  /** Hide this item unless the user holds this permission (super-roles always pass). */
  permission?: string
  /** Hide this item unless the user holds at least one listed permission. */
  anyPermissions?: string[]
  /**
   * Hide unless the session is representative department or a privileged role
   * (developer / super-admin / admin). Combined with permission checks.
   */
  requiresRepresentativeAccess?: boolean
  /** Hide from representative-department employees (privileged roles still see it). */
  hideFromRepresentativeDepartment?: boolean
  /** Hide from accounts-department employees (privileged roles still see it). */
  hideFromAccountsDepartment?: boolean
  /** Hide from transport-department employees (privileged roles still see it). */
  hideFromTransportDepartment?: boolean
  /** Hide from developer / super-admin / admin (personal work queues). */
  hideFromPrivilegedRoles?: boolean
  /** Hide from developer / super-admin. Regular admin still sees the item. */
  hideFromSuperRoles?: boolean
}

export interface ModuleNavConfig {
  id: string
  title: string
  homeRoute: string
  items: ModuleNavItem[]
}

export const MODULE_NAV_CONFIG: ModuleNavConfig[] = [
  {
    id: 'management',
    title: 'مركز التحكم',
    homeRoute: '/management',
    items: [
      {
        path: '/management',
        label: 'مركز التحكم',
        icon: Gauge,
        permission: MANAGEMENT_DASHBOARD_VIEW,
      },
      {
        path: '/management/exceptions',
        label: 'التنبيهات التشغيلية',
        icon: AlertTriangle,
        permission: MANAGEMENT_EXCEPTIONS_VIEW,
      },
      {
        path: '/management/workloads',
        label: 'أحمال العمل',
        icon: Users,
        permission: MANAGEMENT_WORKLOADS_VIEW,
      },
      {
        path: '/management/audit',
        label: 'سجل النشاط',
        icon: ScrollText,
        permission: MANAGEMENT_AUDIT_VIEW,
      },
      {
        path: '/management/access-control',
        label: 'التحكم في الوصول',
        icon: KeyRound,
        permission: MANAGEMENT_ACCESS_CONTROL_VIEW,
      },
    ],
  },
  {
    id: 'customs',
    title: 'التخليص الجمركي',
    homeRoute: '/shipments',
    items: [
      {
        path: '/shipments',
        label: 'جميع الشحنات',
        icon: Ship,
        permission: 'shipments.index',
      },
      {
        path: '/shipments/my',
        label: 'معاملاتي',
        icon: ClipboardCheck,
        permission: 'shipments.index',
        hideFromRepresentativeDepartment: true,
        hideFromAccountsDepartment: true,
        hideFromTransportDepartment: true,
        hideFromPrivilegedRoles: true,
      },
      {
        path: '/shipments/representative',
        label: 'أذونات التسليم',
        icon: UserCheck,
        permission: 'shipments.index',
        requiresRepresentativeAccess: true,
      },
      {
        path: '/daily-updates',
        label: 'التحديث اليومي',
        icon: ClipboardList,
        permission: 'daily-updates.index',
        hideFromTransportDepartment: true,
      },
      {
        path: '/clearance/reports',
        label: 'التقارير',
        icon: BarChart3,
        permission: 'shipments.index',
      },
    ],
  },
  {
    id: 'clients',
    title: 'البيانات الأساسية',
    homeRoute: '/clients',
    items: [
      { path: '/clients', label: 'العملاء', icon: Users, permission: 'clients.index' },
      {
        path: '/client-branches',
        label: 'العميل الفرعي',
        icon: GitBranch,
        permission: 'sub-clients.index',
      },
      {
        path: '/contracts',
        label: 'العقود',
        icon: FileText,
        permission: 'contracts.index',
      },
      { path: '/countries', label: 'الدول', icon: Globe, permission: 'countries.index' },
      { path: '/cities', label: 'المدن', icon: MapPin, permission: 'cities.index' },
      { path: '/ports', label: 'الموانئ', icon: Anchor, permission: 'ports.index' },
      { path: '/terminals', label: 'المحطات', icon: Warehouse, permission: 'terminals.index' },
      {
        path: '/shipping-lines',
        label: 'خطوط الشحن',
        icon: Ship,
        permission: 'shipping-lines.index',
      },
      {
        path: '/freight-forwarders',
        label: 'وكلاء الشحن',
        icon: Building2,
        permission: 'freight-forwarders.index',
      },
      { path: '/agents', label: 'الوكلاء', icon: UserCheck, permission: 'agents.index' },
      { path: '/suppliers', label: 'الموردون', icon: Building2, permission: 'suppliers.index' },
      {
        path: '/document-types',
        label: 'أنواع المستندات',
        icon: FileText,
        permission: 'document-types.index',
      },
      {
        path: '/charge-types',
        label: 'أنواع الرسوم',
        icon: Receipt,
        permission: 'shipment-charge-types.index',
      },
      {
        path: '/shipment-update-statuses',
        label: 'حالات تحديث الشحنة',
        icon: Tags,
        permission: 'shipment-update-statuses.index',
      },
    ],
  },
  {
    id: 'transport',
    title: 'النقل',
    homeRoute: '/transport',
    items: [
      { path: '/transport', label: 'نظرة عامة', icon: LayoutDashboard },
      {
        path: '/transport/work-queue',
        label: 'قائمة العمل',
        icon: ListTodo,
        permission: 'transport-work-queue.index',
      },
      {
        path: '/transport/orders',
        label: 'سجل أوامر النقل',
        icon: ClipboardList,
        permission: 'transport-orders.index',
      },
      {
        path: '/transport/trips',
        label: 'سجل الرحلات',
        icon: Route,
        permission: 'transport-trips.index',
      },
      {
        path: '/transport/carriers',
        label: 'شركات النقل',
        icon: Building2,
        permission: 'transport-carriers.index',
      },
      {
        path: '/transport/drivers',
        label: 'السائقون',
        icon: Users,
        permission: 'transport-drivers.index',
      },
      {
        path: '/transport/vehicles',
        label: 'المركبات',
        icon: Truck,
        permission: 'transport-vehicles.index',
      },
    ],
  },
  {
    id: 'yards',
    title: 'الساحات',
    homeRoute: '/yards/dashboard',
    items: [
      {
        path: '/yards/dashboard',
        label: 'نظرة عامة',
        icon: LayoutDashboard,
        anyPermissions: ['yards.index', 'yard-entries.index'],
      },
      {
        path: '/yards',
        label: 'الساحات',
        icon: Warehouse,
        permission: 'yards.index',
      },
      {
        path: '/yard-entries',
        label: 'سجلات الدخول والخروج',
        icon: ClipboardList,
        permission: 'yard-entries.index',
      },
      {
        path: '/yard-service-rates',
        label: 'أسعار وخدمات الساحات',
        icon: Tags,
        permission: 'yard-service-rates.index',
      },
    ],
  },
  {
    id: 'finance',
    title: 'الحسابات',
    homeRoute: '/finance',
    items: [
      {
        path: '/finance',
        label: 'الحسابات',
        icon: Wallet,
        anyPermissions: [
          'shipment-charges.index',
          'shipment-charges.show',
          'shipment-charges.store',
          'shipment-charges.update',
          'shipment-charges.destroy',
          'payment-requests.index',
          'payment-requests.show',
          'payment-requests.store',
          'payment-requests.update',
          'client-invoices.index',
          'client-invoices.show',
          'client-invoices.store',
          'client-advances.index',
          'employee-advances.index',
          'general-expenses.index',
          'accounts-chart.index',
          'client-ledgers.index',
          'finance-settings.index',
          'fiscal-years.preview',
          'financial-reports.trial-balance',
          'financial-reports.profit-loss',
          'financial-reports.balance-sheet',
          'financial-reports.account-statement',
          'financial-reports.client-statement',
        ],
      },
      {
        path: '/finance/payment-requests',
        label: 'طلبات السداد',
        icon: Receipt,
        permission: 'payment-requests.index',
      },
      {
        path: '/finance/invoices',
        label: 'سجل الفواتير',
        icon: FileText,
        anyPermissions: ['client-invoices.index', 'client-invoices.show'],
      },
      {
        path: '/finance/invoicing',
        label: 'فوترة الشحنات',
        icon: FileText,
        anyPermissions: ['client-invoices.index', 'client-invoices.store'],
      },
      {
        path: '/finance/advances',
        label: 'الدفعات المقدمة',
        icon: Wallet,
        anyPermissions: ['client-advances.index', 'client-advances.store'],
      },
      {
        path: '/finance/employee-advances',
        label: 'عهدة الموظفين',
        icon: Wallet,
        anyPermissions: ['employee-advances.index', 'employee-advances.store'],
      },
      {
        path: '/finance/expenses',
        label: 'المصروفات العامة',
        icon: Receipt,
        anyPermissions: ['general-expenses.index', 'general-expenses.store'],
      },
      {
        path: '/finance/accounts',
        label: 'دليل الحسابات',
        icon: Landmark,
        permission: 'accounts-chart.index',
      },
      {
        path: '/finance/ledgers',
        label: 'كشف العميل',
        icon: BookOpen,
        permission: 'client-ledgers.index',
      },
      {
        path: '/finance/reports',
        label: 'التقارير المالية',
        icon: BarChart3,
        anyPermissions: [
          'financial-reports.trial-balance',
          'financial-reports.profit-loss',
          'financial-reports.balance-sheet',
          'financial-reports.account-statement',
          'financial-reports.client-statement',
        ],
      },
      {
        path: '/finance/settings',
        label: 'إعدادات الحسابات',
        icon: Settings,
        anyPermissions: ['finance-settings.index', 'fiscal-years.preview', 'fiscal-years.close'],
      },
    ],
  },
  {
    id: 'admin',
    title: 'الإدارة',
    homeRoute: '/admin',
    items: [
      { path: '/admin', label: 'نظرة عامة', icon: Settings },
      { path: '/users', label: 'المستخدمون', icon: UserCog, permission: 'users.index' },
      {
        path: '/roles',
        label: 'الأدوار والصلاحيات',
        icon: ShieldCheck,
        permission: 'roles.index',
      },
      {
        path: '/permissions',
        label: 'الصلاحيات',
        icon: KeyRound,
        permission: 'permissions.index',
      },
      {
        path: '/departments',
        label: 'الأقسام',
        icon: Building2,
        permission: 'departments.index',
      },
      {
        path: '/settings',
        label: 'الإعدادات',
        icon: Settings,
        permission: 'company-settings.show',
        hideFromSuperRoles: true,
      },
    ],
  },
  {
    id: 'settings',
    title: 'الإعدادات',
    homeRoute: '/settings/company',
    items: [
      {
        path: '/settings/company',
        label: 'بيانات الشركة',
        icon: Building2,
        permission: 'company-settings.show',
        hideFromSuperRoles: true,
      },
    ],
  },
  {
    id: 'tasks',
    title: 'المهام',
    homeRoute: '/tasks',
    items: [
      {
        path: '/tasks',
        label: 'المهام العامة',
        icon: CheckSquare,
        anyPermissions: ['todos.my', 'todos.index', 'todos.store'],
      },
    ],
  },
]

/** Longest-prefix match — e.g. /clients/5/edit → clients module */
const PATH_PREFIXES = MODULE_NAV_CONFIG.flatMap((module) =>
  module.items.map((item) => ({ prefix: item.path, moduleId: module.id }))
).sort((a, b) => b.prefix.length - a.prefix.length)

export function getModuleIdFromPath(pathname: string): string | null {
  const match = PATH_PREFIXES.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
  return match?.moduleId ?? null
}

export function getModuleNav(moduleId: string | null): ModuleNavConfig | null {
  if (!moduleId) return null
  return MODULE_NAV_CONFIG.find((m) => m.id === moduleId) ?? null
}

/** Filters out nav items the user lacks permission for (items with no `permission` are always visible). */
export function filterNavItemsByPermission(
  items: ModuleNavItem[],
  hasPermission: (permission: string) => boolean,
  hasAnyPermission: (permissions: string[]) => boolean,
  options?: {
    canAccessRepresentativeQueue?: boolean
    hideMyShipmentsForRepresentative?: boolean
    hideMyShipmentsForAccounts?: boolean
    hideClearanceForTransport?: boolean
    hideMyShipmentsForPrivileged?: boolean
    hideForSuperRoles?: boolean
  }
): ModuleNavItem[] {
  return items.filter((item) => {
    if (item.hideFromRepresentativeDepartment && options?.hideMyShipmentsForRepresentative) {
      return false
    }
    if (item.hideFromAccountsDepartment && options?.hideMyShipmentsForAccounts) {
      return false
    }
    if (item.hideFromTransportDepartment && options?.hideClearanceForTransport) {
      return false
    }
    if (item.hideFromPrivilegedRoles && options?.hideMyShipmentsForPrivileged) {
      return false
    }
    if (item.hideFromSuperRoles && options?.hideForSuperRoles) {
      return false
    }
    if (item.requiresRepresentativeAccess) {
      return Boolean(options?.canAccessRepresentativeQueue)
    }
    if (item.permission && !hasPermission(item.permission)) return false
    if (item.anyPermissions && !hasAnyPermission(item.anyPermissions)) return false
    return true
  })
}
