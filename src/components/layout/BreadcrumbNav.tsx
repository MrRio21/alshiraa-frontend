import { Link, useLocation } from 'react-router-dom'
import { ChevronLeft, Home } from 'lucide-react'

const ROUTE_LABELS: Record<string, string> = {
  '': 'لوحة التحكم',
  shipments: 'الشحنات',
  details: 'تفاصيل الشحنة',
  clients: 'العملاء',
  'client-branches': 'العميل الفرعي',
  create: 'إضافة جديد',
  edit: 'تعديل',
  agents: 'الوكلاء',
  drivers: 'السائقين',
  finance: 'المالية',
  suppliers: 'الموردون',
  ports: 'الموانئ',
  terminals: 'المحطات',
  'attachment-names': 'أسماء المرفقات',
  'freight-forwarders': 'وكلاء الشحن',
  'shipping-lines': 'شركات الشحن',
  'shipment-statuses': 'حالات الشحنات',
  users: 'المستخدمون',
  roles: 'الأدوار والصلاحيات',
  settings: 'الإعدادات',
  reports: 'التقارير',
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

  return ROUTE_LABELS[last] ?? last
}

export function BreadcrumbNav() {
  const location = useLocation()
  const segments = location.pathname.split('/').filter(Boolean)
  const currentLabel = resolveCurrentLabel(segments)

  return (
    <nav className="flex items-center gap-2 text-sm">
      <Link
        to="/"
        className="text-slate-400 hover:text-navy-700 transition-colors"
      >
        <Home className="w-4 h-4" />
      </Link>
      {segments.length > 0 && (
        <>
          <ChevronLeft className="w-3 h-3 text-slate-300" />
          <span className="font-medium text-slate-700">{currentLabel}</span>
        </>
      )}
      {segments.length === 0 && (
        <span className="font-medium text-slate-700">{currentLabel}</span>
      )}
    </nav>
  )
}
