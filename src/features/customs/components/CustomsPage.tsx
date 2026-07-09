import { Link } from 'react-router-dom'
import { Shield, Ship, Anchor, Warehouse, ArrowLeft } from 'lucide-react'

const QUICK_LINKS = [
  {
    title: 'الشحنات',
    description: 'إدارة ومتابعة الشحنات',
    path: '/shipments',
    icon: Ship,
    color: '#0ea5e9',
  },
  {
    title: 'الموانئ',
    description: 'إدارة الموانئ',
    path: '/ports',
    icon: Anchor,
    color: '#1B4F9C',
  },
  {
    title: 'المحطات',
    description: 'إدارة محطات التفريغ',
    path: '/terminals',
    icon: Warehouse,
    color: '#8b5cf6',
  },
]

export default function CustomsPage() {
  return (
    <div className="animate-slide-up space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50">
          <Shield className="h-6 w-6 text-navy-700" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">التخليص الجمركي</h1>
          <p className="text-sm text-slate-500">إدارة عمليات التخليص الجمركي والاستيراد</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {QUICK_LINKS.map((link) => {
          const Icon = link.icon
          return (
            <Link
              key={link.path}
              to={link.path}
              className="group card-hover flex flex-col gap-3 p-6"
            >
              <div
                className="flex h-12 w-12 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${link.color}15` }}
              >
                <Icon className="h-6 w-6" style={{ color: link.color }} />
              </div>
              <div>
                <h2 className="font-bold text-slate-800">{link.title}</h2>
                <p className="mt-1 text-sm text-slate-500">{link.description}</p>
              </div>
              <ArrowLeft className="h-4 w-4 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100" />
            </Link>
          )
        })}
      </div>
    </div>
  )
}
