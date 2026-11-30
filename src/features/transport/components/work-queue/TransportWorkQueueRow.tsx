import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { CargoForm } from '@/features/shipments/types/shipment.type'
import { CARGO_FORM_LABELS } from '@/features/shipments/utils/shipmentLabels'
import { ShipmentModeBadge } from '../shared/ShipmentModeBadge'
import { ContainerReturnDate } from '../shared/ContainerReturnDate'
import { cn } from '@/lib/utils'
import { readinessCodeLabel } from '@/features/shipments/utils/followUpLabels'
import { useMarkTransportWorkQueueWorking } from '../../hooks/useTransportWorkQueue'
import type { TransportOrder, TransportOrderContainer } from '../../types/transportOrder.type'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import type { TransportContainerProgress } from '../../types/transportTripContainer.type'
import { workQueuePartyName } from '../../utils/transportWorkQueue.helpers'
import {
  formatWorkQueueDestinationView,
  formatWorkQueueProgressView,
} from '../../utils/workQueueProgress.helpers'
import { ExpectedDepartureControl } from './ExpectedDepartureControl'
import { WorkQueueItemActions } from './WorkQueueItemActions'
import {
  WORK_QUEUE_STAGE_LABELS,
  WORK_QUEUE_STAGE_STYLES,
  formatWorkQueueContainerCount,
  formatWorkQueueRoute,
  resolveWorkQueueStage,
  type WorkQueueStage,
} from './workQueuePresentation'
import { t } from '@/i18n/t'

interface TransportWorkQueueRowProps {
  item: TransportWorkQueueItem
  activeOrder: TransportOrder | null
  isOrderLookupLoading: boolean
  containers?: TransportOrderContainer[] | null
  progress?: TransportContainerProgress | null
  focused?: boolean
  variant: 'mobile' | 'desktop'
}

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

function collectWarning(item: TransportWorkQueueItem): string | null {
  if (item.transport_status === 'working' && !item.expected_departure_at) {
    return t('موعد الخروج غير محدد')
  }
  if (item.was_transferred_with_override) {
    const codes = item.override_missing_requirements ?? []
    return codes.length > 0
      ? `تجاوز الجاهزية — ${codes.map((code) => readinessCodeLabel(code)).join('، ')}`
      : t('تجاوز الجاهزية')
  }
  if (item.readiness.has_storage_fees) {
    return t('أرضيات')
  }
  return null
}

function StageChip({ stage }: { stage: WorkQueueStage }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold',
        WORK_QUEUE_STAGE_STYLES[stage]
      )}
    >
      {t(WORK_QUEUE_STAGE_LABELS[stage])}
    </span>
  )
}

function ModeBadge({ item }: { item: TransportWorkQueueItem }) {
  const form = item.cargo_form as CargoForm | null | undefined
  return <ShipmentModeBadge mode={item.shipment_mode} detail={form ? t(CARGO_FORM_LABELS[form]) : null} />
}

function TransactionLink({ item }: { item: TransportWorkQueueItem }) {
  const label = item.transaction_number || `#${item.shipment_id}`
  return (
    <Link
      to={`/shipments/${item.shipment_id}`}
      className="text-sm font-bold text-navy-700 hover:underline"
    >
      <LtrValue>{label}</LtrValue>
    </Link>
  )
}

export function TransportWorkQueueRow({
  item,
  activeOrder,
  isOrderLookupLoading,
  containers = null,
  progress = null,
  focused = false,
  variant,
}: TransportWorkQueueRowProps) {
  const { mutate: markWorking, isPending, variables } = useMarkTransportWorkQueueWorking()
  const isStarting = isPending && variables === item.shipment_id
  const stage = resolveWorkQueueStage(activeOrder)
  // Lookup still pending → no chip yet, rather than a wrong "new" chip.
  const visibleStage = isOrderLookupLoading ? null : stage
  const clientName = workQueuePartyName(item.client)
  const destination = formatWorkQueueDestinationView(
    item.delivery.delivery_city,
    containers ?? activeOrder?.containers
  )
  const progressView = item.cargo.is_container_cargo
    ? formatWorkQueueProgressView(
        progress?.summary,
        item.cargo.containers_count || item.cargo.containers?.length || 0
      )
    : null
  const origin = formatWorkQueueRoute(item).origin
  const cargoCell = progressView?.compactText || formatWorkQueueContainerCount(item)
  const warning = stage === 'completed' ? null : collectWarning(item)
  const departure = stage === 'completed' ? null : (
    <ExpectedDepartureControl
      key={`${item.shipment_id}-${item.expected_departure_at ?? ''}`}
      shipmentId={item.shipment_id}
      value={item.expected_departure_at}
    />
  )
  const actions = (
    <WorkQueueItemActions
      item={item}
      activeOrder={activeOrder}
      isOrderLookupLoading={isOrderLookupLoading}
      stage={stage}
      isStarting={isStarting}
      onStartWorking={() => markWorking(item.shipment_id)}
    />
  )

  if (variant === 'mobile') {
    return (
      <div className={cn('space-y-1.5 px-3 py-2.5', focused && 'bg-navy-50/40', 'hover:bg-slate-50/80')}>
        <div className="flex items-start justify-between gap-2">
          <TransactionLink item={item} />
          {visibleStage && <StageChip stage={visibleStage} />}
        </div>
        <p className="text-xs text-slate-500">
          {item.bl_number ? <LtrValue>{item.bl_number}</LtrValue> : '—'}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-sm text-slate-700">{clientName}</span>
          <ModeBadge item={item} />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-slate-600">
          <span>{origin || '—'}</span>
          <span title={destination.detail ?? undefined} data-testid="work-queue-destination">
            {destination.label}
          </span>
          <span
            className="font-semibold tabular-nums text-slate-800"
            data-testid="work-queue-container-progress"
            title={progressView?.mixed ? t('الحاويات ليست في الحالة نفسها') : undefined}
          >
            {cargoCell}
          </span>
          {item.cargo.return_due_date ? (
            <ContainerReturnDate date={item.cargo.return_due_date} mixed={item.cargo.return_due_mixed} />
          ) : null}
          {warning && (
            <span className="inline-flex items-center gap-1 text-[11px] text-amber-700">
              <AlertTriangle className="h-3 w-3" />
              {warning}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {departure}
          {actions}
        </div>
      </div>
    )
  }

  return (
    <tr className={cn('border-b border-slate-100 last:border-0', focused && 'bg-navy-50/30', 'hover:bg-slate-50/80')}>
      <td className="px-3 py-2 align-middle">
        <TransactionLink item={item} />
      </td>
      <td className="px-3 py-2 align-middle text-xs text-slate-500">
        {item.bl_number ? <LtrValue className="font-medium text-slate-600">{item.bl_number}</LtrValue> : '—'}
      </td>
      <td className="max-w-[9rem] truncate px-3 py-2 align-middle text-sm text-slate-700">{clientName}</td>
      <td className="px-3 py-2 align-middle">
        <ModeBadge item={item} />
      </td>
      <td className="max-w-[10rem] truncate px-3 py-2 align-middle text-sm text-slate-600">
        {origin || '—'}
      </td>
      <td className="px-3 py-2 align-middle text-sm text-slate-600">
        <span className="inline-flex min-w-0 items-center gap-1">
          <span className="truncate" title={destination.detail ?? undefined} data-testid="work-queue-destination">
            {destination.label}
          </span>
          {warning && (
            <span className="inline-flex shrink-0 items-center text-amber-600" title={warning}>
              <AlertTriangle className="h-3.5 w-3.5" />
              <span className="sr-only">{warning}</span>
            </span>
          )}
        </span>
      </td>
      <td
        className="max-w-[14rem] px-3 py-2 align-middle text-sm font-semibold text-slate-800"
        data-testid="work-queue-container-progress"
        title={progressView?.mixed ? t('الحاويات ليست في الحالة نفسها') : cargoCell}
      >
        <span className="block leading-5">{cargoCell}</span>
      </td>
      <td className="px-3 py-2 align-middle" data-testid="work-queue-return-date">
        <ContainerReturnDate date={item.cargo.return_due_date} mixed={item.cargo.return_due_mixed} />
      </td>
      <td className="px-3 py-2 align-middle">{visibleStage ? <StageChip stage={visibleStage} /> : '—'}</td>
      <td className="px-3 py-2 align-middle">
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {departure}
          {actions}
        </div>
      </td>
    </tr>
  )
}
