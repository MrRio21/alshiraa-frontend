import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { EditTransportOrderDefaultsAction } from './EditTransportOrderDefaultsAction'
import { TransportOrderStatusActions } from './TransportOrderStatusActions'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import { OrderPodDownloadButton } from '../pod/OrderPodDownloadButton'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import type { TransportOrder } from '../../types/transportOrder.type'
import { HandShipmentToAccountsButton } from '@/features/shipments/components/workflow/HandShipmentToAccountsButton'
import { t } from '@/i18n/t'

function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

function MetaChip({
  label,
  value,
  mono,
}: {
  label: string
  value: ReactNode
  mono?: boolean
}) {
  return (
    <div className="min-w-0 rounded-xl border border-white/15 bg-white/10 px-3 py-2">
      <p className="text-[10px] font-medium tracking-wide text-blue-50/70">{label}</p>
      <div
        className={cn(
          'mt-1 break-words text-sm font-semibold text-white',
          mono && 'font-mono tracking-tight'
        )}
      >
        {value ?? '—'}
      </div>
    </div>
  )
}

interface TransportOrderDetailsHeaderProps {
  order: TransportOrder
  transactionNumber: string | null
  clientName: string
  routeLabel: string
  routeValue: string
  cargoType: string
  tripsCount: string
  containerLabel: ReactNode
  seaContainer: boolean
  billingReady: boolean
  canShowShipment: boolean
  shipmentStage?: string | null
}

export function TransportOrderDetailsHeader({
  order,
  transactionNumber,
  clientName,
  routeLabel,
  routeValue,
  cargoType,
  tripsCount,
  containerLabel,
  seaContainer,
  billingReady,
  canShowShipment,
  shipmentStage,
}: TransportOrderDetailsHeaderProps) {
  const identity = transactionNumber || order.order_number

  return (
    <header className="overflow-hidden rounded-2xl border border-navy-800/15 bg-[#1a3460] shadow-[0_1px_2px_rgb(0_0_0/0.06)]">
      <div className="p-5">
        <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-blue-100/75">
          <Link to="/transport" className="hover:text-white">
            {t('النقل')}
          </Link>
          <ChevronLeft className="h-3.5 w-3.5" />
          <Link to="/transport/orders" className="hover:text-white">
            {t('سجل أوامر النقل')}
          </Link>
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="text-blue-50/90">{t('سجل الأمر')}</span>
        </nav>

        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <h1 className="break-all font-mono text-2xl font-bold tracking-tight text-white">
            <Ltr>{identity}</Ltr>
          </h1>
          <TransportOrderStatusBadge status={order.status} label={order.status_label} />
          {billingReady ? (
            <span className="rounded-full border border-emerald-200/40 bg-emerald-400/20 px-2.5 py-0.5 text-xs font-medium text-emerald-50">
              {t('جاهز للفوترة')}
            </span>
          ) : null}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-blue-50/90">
          {transactionNumber ? (
            <p>
              <span className="text-[11px] text-blue-100/60">{t('أمر النقل')} </span>
              <Ltr className="font-medium text-white">{order.order_number}</Ltr>
            </p>
          ) : null}
          {order.shipment_id && canShowShipment ? (
            <Link
              to={`/shipments/${order.shipment_id}`}
              className="text-[13px] font-medium text-blue-100 hover:text-white hover:underline"
            >
              {t('فتح الشحنة')}
            </Link>
          ) : null}
        </div>

        <p className="mt-2 max-w-xl text-xs leading-5 text-blue-100/70">
          {seaContainer
            ? t('هذه الصفحة سجل للأمر والتكلفة والصلاحيات. التشغيل اليومي من شاشة تشغيل الشحنة.')
            : t('هذه الصفحة سجل أمر النقل: التخطيط والرحلات والتكلفة.')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 border-t border-white/10 bg-[#254876] px-5 py-3 sm:grid-cols-2 xl:grid-cols-5">
        <MetaChip label={t('العميل')} value={clientName} />
        <MetaChip label={routeLabel} value={routeValue} />
        <MetaChip label={t('نوع البضاعة')} value={cargoType} />
        <MetaChip label={t('الرحلات')} value={tripsCount} />
        <MetaChip label={t('الحاويات')} value={containerLabel} />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white px-4 py-3">
        {seaContainer ? (
          <Link to={transportContainerWorkspacePath(order.id)} className="btn-primary btn-sm">
            {t('متابعة النقل')}
          </Link>
        ) : (
          <OrderPodDownloadButton orderId={order.id} size="sm" />
        )}
        <EditTransportOrderDefaultsAction order={order} label={t('تعديل الافتراضي')} />
        <HandShipmentToAccountsButton
          shipmentId={order.shipment_id}
          currentStage={shipmentStage ?? order.shipment?.current_stage}
          orderStatus={order.status}
        />
        <TransportOrderStatusActions order={order} />
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <Link to="/transport/work-queue">
            <Button variant="ghost" size="sm">
              {t('قائمة العمل')}
            </Button>
          </Link>
          <Link to="/transport/orders">
            <Button variant="outline" size="sm">
              {t('سجل الأوامر')}
            </Button>
          </Link>
        </div>
      </div>
    </header>
  )
}
