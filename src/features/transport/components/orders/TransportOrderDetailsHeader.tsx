import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import { HandShipmentToAccountsButton } from '@/features/transport/components/workflow/HandShipmentToAccountsButton'
import { EditTransportOrderDefaultsAction } from './EditTransportOrderDefaultsAction'
import { TransportOrderStatusActions } from './TransportOrderStatusActions'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import { OrderPodDownloadButton } from '../pod/OrderPodDownloadButton'
import type { TransportOrder } from '../../types/transportOrder.type'

function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

export interface OrderHeaderStat {
  label: string
  value: ReactNode
  /** Highlights a value that needs attention (e.g. urgent priority). */
  emphasis?: 'warning' | 'danger'
}

interface TransportOrderDetailsHeaderProps {
  order: TransportOrder
  transactionNumber: string | null
  stats: OrderHeaderStat[]
  seaContainer: boolean
  billingReady: boolean
  canShowShipment: boolean
  shipmentStage?: string | null
}

/**
 * Branded order header: identity + status, a row of quick facts, and the
 * secondary actions. The operational next step lives in OrderNextStepPanel.
 */
export function TransportOrderDetailsHeader({
  order,
  transactionNumber,
  stats,
  seaContainer,
  billingReady,
  canShowShipment,
  shipmentStage,
}: TransportOrderDetailsHeaderProps) {
  const identity = transactionNumber || order.order_number

  return (
    <header className="overflow-hidden rounded-2xl bg-brand-navy shadow-navy">
      <div className="relative px-5 pb-4 pt-5">
        <nav className="relative mb-3 flex items-center gap-1.5 text-xs text-brand-silver" aria-label={t('مسار الصفحة')}>
          <Link to="/transport/orders" className="hover:text-white">
            {t('أوامر النقل')}
          </Link>
          <ChevronLeft className="h-3.5 w-3.5 ltr:rotate-180" />
          <span className="text-white/90">{t('تفاصيل الأمر')}</span>
        </nav>

        <div className="relative flex flex-wrap items-center gap-2.5">
          <h1 className="font-mono text-2xl font-bold tracking-tight text-white">
            <Ltr>{identity}</Ltr>
          </h1>
          <TransportOrderStatusBadge status={order.status} label={order.status_label} />
          {billingReady ? (
            <span className="rounded-full border border-emerald-300/40 bg-emerald-400/20 px-2.5 py-0.5 text-xs font-medium text-emerald-50">
              {t('جاهز للفوترة')}
            </span>
          ) : null}
        </div>

        <div className="relative mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-brand-silver">
          {transactionNumber ? (
            <span>
              {t('أمر النقل')} <Ltr className="font-medium text-white">{order.order_number}</Ltr>
            </span>
          ) : null}
          {order.shipment_id && canShowShipment ? (
            <Link
              to={`/transport/shipments/${order.shipment_id}/edit`}
              className="inline-flex items-center gap-1 font-medium text-white/90 hover:text-white hover:underline"
            >
              {t('فتح الشحنة')}
              <ExternalLink className="h-3 w-3" />
            </Link>
          ) : null}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-0 bg-brand-navy px-4 py-3">
            <dt className="text-[11px] font-medium text-brand-silver">{stat.label}</dt>
            <dd
              className={cn(
                'mt-1 truncate text-sm font-semibold',
                stat.emphasis === 'danger'
                  ? 'text-red-200'
                  : stat.emphasis === 'warning'
                    ? 'text-amber-200'
                    : 'text-white'
              )}
              title={typeof stat.value === 'string' ? stat.value : undefined}
            >
              {stat.value ?? '—'}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-2 bg-white px-4 py-2.5">
        <EditTransportOrderDefaultsAction order={order} label={t('تعديل البيانات')} />
        {!seaContainer ? <OrderPodDownloadButton orderId={order.id} size="sm" /> : null}
        <HandShipmentToAccountsButton
          shipmentId={order.shipment_id}
          orderId={order.id}
          currentStage={shipmentStage ?? order.shipment?.current_stage}
          orderStatus={order.status}
        />
        <div className="ms-auto">
          <TransportOrderStatusActions order={order} />
        </div>
      </div>
    </header>
  )
}
