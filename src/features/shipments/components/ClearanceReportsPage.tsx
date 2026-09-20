import {
  AlertCircle,
  ClipboardList,
  Headphones,
  Lock,
  Truck,
  UserCheck,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { useShipments } from '../hooks/useShipments'
import { ShipmentStatsCards } from './ShipmentStatsCards'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

interface StatCardProps {
  title: string
  value: number
  icon: LucideIcon
  color: string
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white',
          color
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs text-slate-500">{title}</p>
        <p className="text-lg font-bold text-slate-800">{value}</p>
      </div>
    </div>
  )
}

export function ClearanceReportsPage() {
  const { data, isLoading, isError, error, refetch } = useShipments({
    per_page: 100,
    sort_by: 'transaction_date',
    sort_dir: 'desc',
  })
  const shipments = getPaginatedItems(data)
  const totalCount = getTotalCount(data)

  const unpaidCount = shipments.filter((shipment) => shipment.customs_payment_status === 0).length
  const operationCount = shipments.filter((shipment) => shipment.current_stage === 'operation').length
  const entryCount = shipments.filter((shipment) => shipment.current_stage === 'entry').length
  const followUpCount = shipments.filter((shipment) => shipment.current_stage === 'follow_up').length
  const transportCount = shipments.filter((shipment) => shipment.current_stage === 'transport').length
  const closedCount = shipments.filter(
    (shipment) =>
      shipment.lifecycle_status === 'closed' ||
      shipment.current_stage === 'closed' ||
      shipment.current_stage === 'settled'
  ).length
  const cancelledCount = shipments.filter(
    (shipment) =>
      shipment.lifecycle_status === 'cancelled' || shipment.current_stage === 'cancelled'
  ).length

  return (
    <div className="animate-slide-up space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('تقارير التخليص')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          
          {t('إحصاءات الشحنات ومراحل التخليص')}
        </p>
      </div>

      {isLoading ? (
        <div className="card p-8 text-center text-slate-500">{t('جاري تحميل الإحصاءات...')}</div>
      ) : isError ? (
        <div className="card space-y-3 p-8 text-center">
          <p className="font-medium text-red-600">{t('تعذر تحميل إحصاءات التخليص')}</p>
          <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
          <Button type="button" className="btn-primary" onClick={() => refetch()}>
            
            {t('إعادة المحاولة')}
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-700">{t('إحصاءات الشحنات')}</h2>
            <ShipmentStatsCards shipments={shipments} totalCount={totalCount} />
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-700">{t('مراحل التخليص والحالات')}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              <StatCard title={t('غير مدفوع')} value={unpaidCount} icon={AlertCircle} color="bg-red-600" />
              <StatCard
                title={t('التشغيل')}
                value={operationCount}
                icon={ClipboardList}
                color="bg-gray-600"
              />
              <StatCard title={t('الإدخال')} value={entryCount} icon={UserCheck} color="bg-blue-600" />
              <StatCard
                title={t('المتابعة')}
                value={followUpCount}
                icon={Headphones}
                color="bg-indigo-600"
              />
              <StatCard title={t('النقل')} value={transportCount} icon={Truck} color="bg-yellow-600" />
              <StatCard title={t('مغلق')} value={closedCount} icon={Lock} color="bg-slate-600" />
              <StatCard title={t('ملغى')} value={cancelledCount} icon={XCircle} color="bg-red-600" />
            </div>
          </section>

          <p className="text-xs text-slate-400">
            
            {t('الإحصاءات مبنية على أحدث 100 شحنة يعيدها نظام الشحنات.')}
          </p>
        </div>
      )}
    </div>
  )
}
