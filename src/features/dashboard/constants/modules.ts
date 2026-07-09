import type { LucideIcon } from 'lucide-react'
import {
  Shield,
  ClipboardList,
  Users,
  Truck,
  Warehouse,
  Container,
  Wallet,
  Settings,
  CheckSquare,
} from 'lucide-react'

export interface DashboardModule {
  id: string
  title: string
  icon: LucideIcon
  color: string
  route: string
  description: string
}

export const DASHBOARD_MODULES: DashboardModule[] = [
  {
    id: 'customs',
    title: 'التخليص الجمركي',
    description: 'إدارة عمليات التخليص الجمركي والاستيراد',
    icon: Shield,
    color: '#1B4F9C',
    route: '/customs',
  },
  {
    id: 'daily-updates',
    title: 'التحديث اليومي',
    description: 'متابعة التحديثات والتقارير اليومية',
    icon: ClipboardList,
    color: '#10b981',
    route: '/daily-updates',
  },
  {
    id: 'clients',
    title: 'العملاء',
    description: 'إدارة بيانات العملاء والتعاقدات',
    icon: Users,
    color: '#3b82f6',
    route: '/clients',
  },
  {
    id: 'transport',
    title: 'النقل',
    description: 'إدارة عمليات النقل والشحن البري',
    icon: Truck,
    color: '#f59e0b',
    route: '/transport',
  },
  {
    id: 'yards',
    title: 'الساحات',
    description: 'إدارة ساحات التخزين والتفريغ',
    icon: Warehouse,
    color: '#8b5cf6',
    route: '/yards',
  },
  {
    id: 'container-extension',
    title: 'تمديد الحاويات',
    description: 'طلبات وإدارة تمديد الحاويات',
    icon: Container,
    color: '#ec4899',
    route: '/container-extension',
  },
  {
    id: 'finance',
    title: 'الحسابات',
    description: 'الفواتير والمدفوعات والحسابات',
    icon: Wallet,
    color: '#0d9488',
    route: '/finance',
  },
  {
    id: 'admin',
    title: 'الإدارة',
    description: 'إدارة المستخدمين والأدوار والصلاحيات',
    icon: Settings,
    color: '#64748b',
    route: '/admin',
  },
  {
    id: 'tasks',
    title: 'مهامي',
    description: 'المهام المخصصة والمتابعات',
    icon: CheckSquare,
    color: '#f97316',
    route: '/tasks',
  },
]
