import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { formatExpectedDepartureDisplay } from '../../utils/transportWorkQueue.helpers'
import { formatTransportDate, formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { orderClientName, orderRouteLabel } from '../../utils/containerWorkspace.helpers'
import { EditTransportOrderDefaultsAction } from '../orders/EditTransportOrderDefaultsAction'
import { TransportOrderStatusBadge } from '../orders/TransportOrderStatusBadge'
import type { TransportOrder } from '../../types/transportOrder.type'
import { HandShipmentToAccountsButton } from '@/features/transport/components/workflow/HandShipmentToAccountsButton'
import { t } from '@/i18n/t'

interface ContainerWorkspaceHeaderProps {
  order: TransportOrder
  transactionNumber: string | null
  blNumber: string | null
  bayanNumber: string | null
  containerCount: number
  expectedDepartureAt?: string | null
  shipmentStage?: string | null
  containerReturnDate?: string | null
}

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block font-mono [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

function MetaItem({
  label,
  value,
  ltr,
}: {
  label: string
  value: string
  ltr?: boolean
}) {
  return (
    <span className="inline-flex min-w-0 max-w-full items-baseline gap-1.5">
      <span className="shrink-0 text-[11px] text-navy-600/80">{label}</span>
      <span className="min-w-0 break-all text-sm font-medium text-slate-800 sm:truncate" title={value}>
        {ltr ? <LtrValue>{value}</LtrValue> : value}
      </span>
    </span>
  )
}

export function ContainerWorkspaceHeader({
  order,
  transactionNumber,
  blNumber,
  bayanNumber,
  containerCount,
  expectedDepartureAt,
  shipmentStage,
  containerReturnDate,
}: ContainerWorkspaceHeaderProps) {
  const departure =
    formatExpectedDepartureDisplay(expectedDepartureAt) || formatTransportDateTime(expectedDepartureAt)

  return (
    <header className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] text-slate-400">
            <Link to="/transport/work-queue" className="hover:text-navy-700">
              {t('قائمة العمل')}
            </Link>
            <span className="mx-1.5 text-slate-300">/</span>
            {t('تشغيل الحاويات')}
          </p>
          <h1 className="mt-0.5 text-base font-semibold text-navy-800">{t('تشغيل الحاويات')}</h1>
          <p className="mt-1 text-[11px] font-medium tracking-wide text-slate-400">{t('رقم المعاملة')}</p>
          <p className="break-all text-2xl font-bold leading-tight text-navy-900">
            <LtrValue>{transactionNumber || '—'}</LtrValue>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 text-end">
          <p className="text-[11px] text-slate-400">
            {t('أمر النقل')}{' '}
            <LtrValue className="font-medium text-slate-600">{order.order_number || '—'}</LtrValue>
          </p>
          <TransportOrderStatusBadge status={order.status} label={order.status_label} />
          <Link
            to={`/transport/orders/${order.id}`}
            className="text-[11px] font-medium text-slate-500 hover:text-navy-700 hover:underline"
          >
            {t('تفاصيل متقدمة')}
          </Link>
          <EditTransportOrderDefaultsAction order={order} from="workspace" compact />
          <HandShipmentToAccountsButton
            shipmentId={order.shipment_id}
            orderId={order.id}
            currentStage={shipmentStage ?? order.shipment?.current_stage}
            orderStatus={order.status}
          />
        </div>
      </div>

      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-navy-50 bg-navy-50/70 px-4 py-2.5">
        <MetaItem label="B/L" value={blNumber || '—'} ltr />
        <MetaItem label={t('البيان')} value={bayanNumber || '—'} ltr />
        <MetaItem label={t('العميل')} value={orderClientName(order)} />
        <MetaItem label={t('المسار الافتراضي')} value={orderRouteLabel(order)} />
        <MetaItem label={t('الحاويات')} value={String(containerCount)} />
        <MetaItem
          label={t('المغادرة المتوقعة')}
          value={expectedDepartureAt ? departure || '—' : '—'}
        />
        {containerReturnDate ? (
          <MetaItem label={t('آخر موعد للرجوع')} value={formatTransportDate(containerReturnDate)} />
        ) : null}
      </div>
    </header>
  )
}
