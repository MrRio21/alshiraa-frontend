import type { LucideIcon } from 'lucide-react'
import {
  Shield,
  Users,
  Truck,
  Warehouse,
  Wallet,
  Settings,
  CheckSquare,
  Building2,
} from 'lucide-react'

export interface DashboardModule {
  id: string
  title: string
  icon: LucideIcon
  color: string
  route: string
  description: string
  /** Hide this module card unless the user holds at least one of these permissions. */
  requiredAnyPermission?: string[]
}

export const DASHBOARD_MODULES: DashboardModule[] = [
  {
    id: 'customs',
    title: 'التخليص الجمركي',
    description: 'إدارة الشحنات وعمليات التخليص الجمركي',
    icon: Shield,
    color: '#1B4F9C',
    route: '/shipments',
    requiredAnyPermission: ['shipments.index', 'daily-updates.index'],
  },
  {
    id: 'transport',
    title: 'النقل',
    description: 'إدارة عمليات النقل والشحن البري',
    icon: Truck,
    color: '#f59e0b',
    route: '/transport/work-queue',
    requiredAnyPermission: [
      'transport-work-queue.index',
      'transport-orders.index',
      'transport-trips.index',
      'transport-carriers.index',
      'transport-drivers.index',
      'transport-vehicles.index',
    ],
  },
  {
    id: 'clients',
    title: 'البيانات الأساسية',
    description: 'العملاء والعقود والموردون والوكلاء والموانئ والمحطات',
    icon: Users,
    color: '#3b82f6',
    route: '/clients',
  },
  {
    id: 'yards',
    title: 'الساحات',
    description: 'إدارة ساحات التخزين والتفريغ',
    icon: Warehouse,
    color: '#8b5cf6',
    route: '/yards',
    requiredAnyPermission: [
      'yards.index',
      'yard-entries.index',
      'yard-service-rates.index',
    ],
  },
  {
    id: 'finance',
    title: 'الحسابات',
    description: 'الفوترة والتحصيل والدفعات والتقارير المالية',
    icon: Wallet,
    color: '#0d9488',
    route: '/finance',
    requiredAnyPermission: [
      'shipment-charges.index',
      'shipment-charges.show',
      'payment-requests.index',
      'payment-requests.show',
      'payment-requests.update',
      'client-invoices.index',
      'client-invoices.store',
      'client-advances.index',
      'employee-advances.index',
      'general-expenses.index',
      'accounts-chart.index',
      'client-ledgers.index',
      'finance-settings.index',
      'financial-reports.trial-balance',
      'financial-reports.profit-loss',
      'financial-reports.balance-sheet',
    ],
  },
  {
    id: 'admin',
    title: 'الإدارة',
    description: 'إدارة المستخدمين والأدوار والصلاحيات',
    icon: Settings,
    color: '#64748b',
    route: '/admin',
    requiredAnyPermission: ['users.index', 'roles.index', 'permissions.index', 'departments.index'],
  },
  {
    id: 'settings',
    title: 'الإعدادات',
    description: 'بيانات الشركة المستخدمة في المستندات الرسمية',
    icon: Building2,
    color: '#475569',
    route: '/settings/company',
    requiredAnyPermission: ['company-settings.show'],
  },
  {
    id: 'tasks',
    title: 'المهام',
    description: 'مهام عامة مستقلة غير مرتبطة بالشحنات',
    icon: CheckSquare,
    color: '#f97316',
    route: '/tasks',
    requiredAnyPermission: ['todos.my', 'todos.index', 'todos.store'],
  },
]
