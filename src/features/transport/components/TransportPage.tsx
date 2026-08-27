import { Link } from 'react-router-dom'
import {
  Truck,
  Building2,
  Users,
  LayoutDashboard,
  ClipboardList,
  ListTodo,
  Route,
} from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { cn } from '@/lib/utils'

interface HubCard {
  key: string
  title: string
  description: string
  href: string
  icon: typeof Truck
  permission: string
}

const HUB_CARDS: HubCard[] = [
  {
    key: 'work-queue',
    title: 'قائمة العمل',
    description: 'الشحنات المحوّلة إلى النقل — بدء العمل وتحديد موعد المغادرة',
    href: '/transport/work-queue',
    icon: ListTodo,
    permission: 'transport-work-queue.index',
  },
  {
    key: 'orders',
    title: 'أوامر النقل',
    description: 'متابعة أوامر النقل والحاويات والتكاليف',
    href: '/transport/orders',
    icon: ClipboardList,
    permission: 'transport-orders.index',
  },
  {
    key: 'trips',
    title: 'الرحلات',
    description: 'تعيين الأسطول وانتقال حالات التشغيل',
    href: '/transport/trips',
    icon: Route,
    permission: 'transport-trips.index',
  },
  {
    key: 'carriers',
    title: 'شركات النقل',
    description: 'إدارة شركات النقل الخارجية والشركاء',
    href: '/transport/carriers',
    icon: Building2,
    permission: 'transport-carriers.index',
  },
  {
    key: 'drivers',
    title: 'السائقون',
    description: 'سائقو الشركة والناقلين الخارجيين',
    href: '/transport/drivers',
    icon: Users,
    permission: 'transport-drivers.index',
  },
  {
    key: 'vehicles',
    title: 'المركبات',
    description: 'مركبات النقل ولوحاتها',
    href: '/transport/vehicles',
    icon: Truck,
    permission: 'transport-vehicles.index',
  },
]

function HubCardItem({ card }: { card: HubCard }) {
  const Icon = card.icon
  return (
    <Link to={card.href} className="block h-full">
      <div className="card p-5 card-hover h-full flex items-start gap-3 group">
        <div className="w-11 h-11 rounded-xl bg-navy-gradient shadow-navy text-white flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-slate-800">{card.title}</p>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">{card.description}</p>
        </div>
      </div>
    </Link>
  )
}

export default function TransportPage() {
  return (
    <div className="space-y-6 animate-slide-up" dir="rtl">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <LayoutDashboard className="w-5 h-5 text-navy-700" />
          <h1 className="text-xl font-bold text-slate-800">النقل</h1>
        </div>
        <p className="text-slate-500 text-sm">
          قائمة عمل النقل وأوامر النقل والرحلات والبيانات الأساسية
        </p>
      </div>

      <div className={cn('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4')}>
        {HUB_CARDS.map((card) => (
          <Can key={card.key} permission={card.permission}>
            <HubCardItem card={card} />
          </Can>
        ))}
      </div>
    </div>
  )
}
