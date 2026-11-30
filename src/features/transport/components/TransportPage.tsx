import { Link, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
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
import { t } from '@/i18n/t'

interface HubCard {
  key: string
  title: string
  description: string
  href: string
  icon: typeof Truck
  permission: string
  featured?: boolean
}

const HUB_CARDS: HubCard[] = [
  {
    key: 'work-queue',
    title: 'قائمة العمل',
    description: 'بدء ومتابعة تشغيل الشحنات',
    href: '/transport/work-queue',
    icon: ListTodo,
    permission: 'transport-work-queue.index',
    featured: true,
  },
  {
    key: 'orders',
    title: 'سجل أوامر النقل',
    description: 'سجل ومتابعة أوامر النقل',
    href: '/transport/orders',
    icon: ClipboardList,
    permission: 'transport-orders.index',
  },
  {
    key: 'trips',
    title: 'سجل الرحلات',
    description: 'سجل ومتابعة الرحلات',
    href: '/transport/trips',
    icon: Route,
    permission: 'transport-trips.index',
  },
  {
    key: 'carriers',
    title: 'موردين النقل',
    description: 'إدارة موردين النقل الخارجيين والشركاء',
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
    <Link to={card.href} className={cn('block h-full', card.featured && 'sm:col-span-2 lg:col-span-1')}>
      <div
        className={cn(
          'card card-hover group flex h-full items-start gap-3 p-5',
          card.featured && 'border-navy-700/30'
        )}
      >
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-navy-gradient text-white shadow-navy">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          {card.featured && (
            <p className="mb-0.5 text-[11px] font-medium text-navy-700">{t('التشغيل اليومي')}</p>
          )}
          <p className="font-semibold text-slate-800">{t(card.title)}</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">{t(card.description)}</p>
        </div>
      </div>
    </Link>
  )
}

export default function TransportPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)

  // GLS Transport: entering the module opens the transport shipments list.
  if (hasPermission('transport-work-queue.index')) {
    return <Navigate to="/transport/work-queue" replace />
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <LayoutDashboard className="w-5 h-5 text-navy-700" />
          <h1 className="text-xl font-bold text-slate-800">{t('النقل')}</h1>
        </div>
        <p className="text-sm text-slate-500">
          
          {t('قائمة العمل هي موضع التشغيل اليومي. أوامر النقل والرحلات سجلات للمتابعة المتقدمة.')}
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
