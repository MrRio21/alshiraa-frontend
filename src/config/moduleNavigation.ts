import type { LucideIcon } from 'lucide-react'
import {
  Ship,
  Anchor,
  Warehouse,
  Paperclip,
  Users,
  Building2,
  UserCheck,
  GitBranch,
  ClipboardList,
  Truck,
  Container,
  Wallet,
  Settings,
  CheckSquare,
  UserCog,
  ShieldCheck,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  DollarSign,
  MapPin,
} from 'lucide-react'

export interface ModuleNavItem {
  path: string
  label: string
  icon: LucideIcon
  /** Hide this item unless the user holds this permission (super-roles always pass). */
  permission?: string
}

export interface ModuleNavConfig {
  id: string
  title: string
  homeRoute: string
  items: ModuleNavItem[]
}

export const MODULE_NAV_CONFIG: ModuleNavConfig[] = [
  {
    id: 'customs',
    title: 'التخليص الجمركي',
    homeRoute: '/shipments',
    items: [{ path: '/shipments', label: 'الشحنات', icon: Ship }],
  },
  {
    id: 'daily-updates',
    title: 'التحديث اليومي',
    homeRoute: '/daily-updates',
    items: [{ path: '/daily-updates', label: 'التحديث اليومي', icon: ClipboardList }],
  },
  {
    id: 'clients',
    title: 'البيانات الأساسية',
    homeRoute: '/clients',
    items: [
      { path: '/clients', label: 'العملاء', icon: Users },
      { path: '/client-branches', label: 'العميل الفرعي', icon: GitBranch },
      { path: '/suppliers', label: 'الموردون', icon: Building2 },
      { path: '/agents', label: 'الوكلاء', icon: UserCheck },
      { path: '/ports', label: 'الموانئ', icon: Anchor },
      { path: '/terminals', label: 'المحطات', icon: Warehouse },
      { path: '/attachment-names', label: 'أسماء المرفقات', icon: Paperclip },
      { path: '/yard-service-rates', label: 'أسعار خدمات الساحات', icon: DollarSign },
    ],
  },
  {
    id: 'transport',
    title: 'النقل',
    homeRoute: '/transport',
    items: [
      { path: '/transport', label: 'نظرة عامة', icon: LayoutDashboard },
      {
        path: '/transport/orders',
        label: 'طلبات النقل',
        icon: ClipboardList,
        permission: 'transport-orders.index',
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
      {
        path: '/transport/locations',
        label: 'المواقع',
        icon: MapPin,
        permission: 'transport-locations.index',
      },
    ],
  },
  {
    id: 'yards',
    title: 'الساحات',
    homeRoute: '/yards/dashboard',
    items: [
      { path: '/yards/dashboard', label: 'لوحة القيادة', icon: LayoutDashboard },
      { path: '/yards/inbound', label: 'حركة الدخول', icon: LogIn },
      { path: '/yards/outbound', label: 'الخروج والفوترة', icon: LogOut },
      { path: '/yards', label: 'الساحات والمواقع', icon: Warehouse },
      { path: '/yard-entries', label: 'سجلات الدخول والخروج', icon: ClipboardList },
    ],
  },
  {
    id: 'container-extension',
    title: 'تمديد الحاويات',
    homeRoute: '/container-extension',
    items: [{ path: '/container-extension', label: 'تمديد الحاويات', icon: Container }],
  },
  {
    id: 'finance',
    title: 'الحسابات',
    homeRoute: '/finance',
    items: [{ path: '/finance', label: 'الحسابات', icon: Wallet }],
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
      { path: '/settings', label: 'الإعدادات', icon: Settings },
    ],
  },
  {
    id: 'tasks',
    title: 'مهامي',
    homeRoute: '/tasks',
    items: [{ path: '/tasks', label: 'مهامي', icon: CheckSquare }],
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
  hasPermission: (permission: string) => boolean
): ModuleNavItem[] {
  return items.filter((item) => !item.permission || hasPermission(item.permission))
}
