import { Link, useLocation } from 'react-router-dom'
import { ChevronLeft, Home } from 'lucide-react'
import { getModuleIdFromPath, getModuleNav } from '@/config/moduleNavigation'

const ROUTE_LABELS: Record<string, string> = {
  '': 'لوحة التحكم',
  shipments: 'الشحنات',
  my: 'معاملاتي',
  representative: 'أذونات التسليم',
  'follow-up': 'متابعة العملاء',
  'daily-updates': 'التحديث اليومي',
  details: 'تفاصيل الشحنة',
  clients: 'العملاء',
  'client-branches': 'العميل الفرعي',
  contracts: 'العقود',
  create: 'إضافة جديد',
  edit: 'تعديل',
  agents: 'الوكلاء',
  drivers: 'السائقين',
  finance: 'الحسابات',
  'payment-requests': 'طلبات السداد',
  'transport-invoices': 'فوترة النقل',
  invoicing: 'فوترة الشحنات',
  invoices: 'سجل الفواتير',
  advances: 'الدفعات المقدمة',
  'employee-advances': 'عهدة الموظفين',
  expenses: 'المصروفات العامة',
  accounts: 'دليل الحسابات',
  ledgers: 'كشف العميل',
  suppliers: 'الموردون',
  ports: 'الموانئ',
  terminals: 'المحطات',
  'attachment-names': 'أسماء المرفقات',
  'freight-forwarders': 'وكلاء الشحن',
  'shipping-lines': 'شركات الشحن',
  'shipment-statuses': 'حالات الشحنات',
  departments: 'الأقسام',
  admin: 'الإدارة',
  users: 'المستخدمون',
  roles: 'الأدوار والصلاحيات',
  settings: 'الإعدادات',
  company: 'بيانات الشركة',
  clearance: 'التخليص',
  reports: 'التقارير',
  transport: 'النقل',
  'work-queue': 'قائمة العمل',
  orders: 'سجل أوامر النقل',
  trips: 'سجل الرحلات',
  carriers: 'شركات النقل',
  vehicles: 'المركبات',
  notifications: 'الإشعارات',
  tasks: 'المهام العامة',
  workspace: 'تشغيل الشحنة',
  yards: 'الساحات',
  dashboard: 'نظرة عامة',
  inbound: 'دخول دفعة',
  outbound: 'تسجيل خروج',
  'yard-entries': 'سجلات الدخول والخروج',
  'yard-service-rates': 'أسعار وخدمات الساحات',
  management: 'مركز التحكم',
  exceptions: 'التنبيهات التشغيلية',
  workloads: 'أحمال العمل',
  audit: 'سجل النشاط',
  'access-control': 'التحكم في الوصول',
}

function resolveCurrentLabel(segments: string[]): string {
  if (segments.length === 0) return ROUTE_LABELS['']

  const last = segments[segments.length - 1]

  if (segments[0] === 'shipments' && segments.length === 2 && /^\d+$/.test(last)) {
    return ROUTE_LABELS.details
  }

  if (segments[0] === 'shipments' && last === 'create') {
    return 'إضافة شحنة جديدة'
  }

  if (segments[0] === 'shipments' && segments.length === 3 && segments[2] === 'edit') {
    return 'تعديل الشحنة'
  }

  if (segments[0] === 'attachment-names' && last === 'create') {
    return 'إضافة نوع مرفق'
  }

  if (segments[0] === 'attachment-names' && last === 'edit') {
    return 'تعديل نوع المرفق'
  }

  if (segments[0] === 'clients' && last === 'create') {
    return 'عميل جديد'
  }

  if (segments[0] === 'clients' && last === 'edit') {
    return 'تعديل العميل'
  }

  if (segments[0] === 'client-branches' && last === 'create') {
    return 'إضافة عميل فرعي جديد'
  }

  if (segments[0] === 'client-branches' && last === 'edit') {
    return 'تعديل فرع'
  }

  if (segments[0] === 'client-branches' && segments.length === 2 && /^\d+$/.test(last)) {
    return 'تفاصيل الفرع'
  }

  if (segments[0] === 'departments' && last === 'create') {
    return 'إضافة قسم جديد'
  }

  if (segments[0] === 'departments' && last === 'edit') {
    return 'تعديل القسم'
  }

  if (segments[0] === 'shipments' && segments[1] === 'representative') {
    return segments.length >= 3 ? 'تفاصيل الإذن' : ROUTE_LABELS.representative
  }

  if (segments[0] === 'shipments' && segments[1] === 'my' && segments[2] === 'follow-up') {
    return 'متابعة العملاء'
  }

  if (segments[0] === 'finance' && segments[1] === 'invoices') {
    return segments.length >= 3 ? 'تفاصيل الفاتورة' : ROUTE_LABELS.invoices
  }

  if (segments[0] === 'finance' && segments[1] === 'expenses' && segments[2] === 'create') {
    return 'تسجيل مصروف عام'
  }

  if (segments[0] === 'finance' && segments[1] === 'invoicing') {
    return ROUTE_LABELS.invoicing
  }

  if (segments[0] === 'finance' && segments[1] === 'clearance-invoices') {
    return segments.length >= 4 && segments[2] === 'issue' ? 'إصدار فاتورة تخليص' : ROUTE_LABELS.invoicing
  }

  if (segments[0] === 'finance' && segments[1] === 'transport-invoices') {
    return segments.length >= 3 ? 'سياق فاتورة النقل' : ROUTE_LABELS.invoicing
  }

  if (segments[0] === 'transport' && last === 'workspace') {
    return 'تشغيل الشحنة'
  }

  if (segments[0] === 'transport' && segments[1] === 'work-queue' && last === 'create-order') {
    return 'إنشاء أمر نقل'
  }

  if (segments[0] === 'yards' && segments.length === 2 && /^\d+$/.test(last)) {
    return 'تفاصيل الساحة'
  }

  if (segments[0] === 'yards' && last === 'new') {
    return 'إضافة ساحة'
  }

  if (segments[0] === 'yard-entries' && last === 'new') {
    return 'تسجيل دخول'
  }

  if (segments[0] === 'yard-entries' && segments.length === 2 && /^\d+$/.test(last)) {
    return 'تفاصيل الدخول'
  }

  if (segments[0] === 'management' && segments[1] === 'access-control' && segments[2] === 'users') {
    return 'وصول المستخدم'
  }

  return ROUTE_LABELS[last] ?? last
}

export function BreadcrumbNav() {
  const location = useLocation()
  const segments = location.pathname.split('/').filter(Boolean)
  const currentLabel = resolveCurrentLabel(segments)
  const moduleNav = getModuleNav(getModuleIdFromPath(location.pathname))
  const showAdminGroup =
    moduleNav?.id === 'admin' && (segments[0] !== 'admin' || segments.length > 1)

  return (
    <nav className="flex min-w-0 items-center gap-1 text-sm sm:gap-2">
      <Link
        to="/"
        className="shrink-0 text-slate-400 hover:text-navy-700 transition-colors"
      >
        <Home className="w-4 h-4" />
      </Link>
      {showAdminGroup && (
        <>
          <ChevronLeft className="h-3 w-3 shrink-0 text-slate-300" />
          <Link to="/admin" className="shrink-0 text-slate-500 hover:text-navy-700 transition-colors">
            الإدارة
          </Link>
        </>
      )}
      {segments.length > 0 && (
        <>
          <ChevronLeft className="h-3 w-3 shrink-0 text-slate-300" />
          <span className="truncate font-medium text-slate-700">{currentLabel}</span>
        </>
      )}
      {segments.length === 0 && (
        <span className="truncate font-medium text-slate-700">{currentLabel}</span>
      )}
    </nav>
  )
}
