import { Link } from 'react-router-dom'
import { Plus, UserPlus, FileText, Settings } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { t } from '@/i18n/t'

interface QuickAction {
  label: string
  icon: LucideIcon
  href: string
  color: string
  textColor: string
}

const actions: QuickAction[] = [
  {
    label: 'شحنة جديدة',
    icon: Plus,
    href: '/shipments',
    color: 'bg-navy-gradient',
    textColor: 'text-white',
  },
  {
    label: 'عميل جديد',
    icon: UserPlus,
    href: '/clients',
    color: 'bg-slate-800',
    textColor: 'text-white',
  },
  {
    label: 'تقرير الشهر',
    icon: FileText,
    href: '/clearance/reports',
    color: 'bg-white border border-slate-200',
    textColor: 'text-slate-700',
  },
  {
    label: 'إعدادات النظام',
    icon: Settings,
    href: '/settings',
    color: 'bg-white border border-slate-200',
    textColor: 'text-slate-700',
  },
]

export function QuickActions() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {actions.map((action) => (
        <Link
          key={t(action.label)}
          to={action.href}
          className={`${action.color} ${action.textColor} rounded-xl p-4 flex items-center gap-3 hover:shadow-md transition-all duration-150 cursor-pointer`}
        >
          <action.icon className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-medium">{t(action.label)}</span>
        </Link>
      ))}
    </div>
  )
}
