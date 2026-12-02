import { Link } from 'react-router-dom'
import { Anchor, ClipboardList } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import { formatTransportDate } from '../../utils/transportOrder.helpers'
import { workQueuePortName } from '../../utils/transportWorkQueue.helpers'
import { ShipmentModeBadge } from '../shared/ShipmentModeBadge'
import { ContainerReturnDate } from '../shared/ContainerReturnDate'
import {
  ContainerCountCell,
  LtrText,
  PriorityBadge,
  ReferenceText,
} from './ordersListParts'
import { URGENT_FIRST_CELL, URGENT_ROW, isUrgentPriority } from '../../utils/transportOrderPriority'

/**
 * A registered shipment that has no transport order yet. It is listed on the
 * orders page as soon as it is saved, marked "جديد" and "بدون أمر نقل", with
 * the action that opens its order.
 */
export function PendingShipmentTableRow({ item }: { item: TransportWorkQueueItem }) {
  const urgent = isUrgentPriority(item.priority)
  return (
    <tr
      className={cn(
        'group border-b border-slate-100 transition-colors last:border-b-0',
        urgent ? URGENT_ROW : 'bg-sky-50/40 hover:bg-sky-50/80'
      )}
      data-testid="pending-shipment-row"
    >
      <td className={cn('h-14 px-3 align-middle text-start', urgent && URGENT_FIRST_CELL)}>
        <PendingIdentity item={item} />
      </td>
      <td className="h-14 px-3 align-middle text-start">
        <span
          className="inline-flex items-center whitespace-nowrap rounded border border-dashed border-slate-300 px-1.5 py-px text-[11px] font-medium text-slate-500"
          data-testid="pending-no-order-badge"
        >
          {t('بدون أمر نقل')}
        </span>
      </td>
      <td className="h-14 px-3 align-middle text-start">
        <ReferenceText value={item.bl_number?.trim() || null} />
      </td>
      <td
        className={cn(
          'h-14 max-w-[10rem] truncate px-3 align-middle font-medium text-slate-800',
          urgent ? 'text-[14px]' : 'text-[13px]'
        )}
        title={partyName(item)}
      >
        {partyName(item)}
      </td>
      <td className="h-14 px-3 align-middle">
        <ShipmentModeBadge mode={item.shipment_mode} />
      </td>
      <td className="h-14 px-3 align-middle">
        <ContainerCountCell
          isContainerCargo={item.cargo.is_container_cargo}
          count={item.cargo.containers_count || item.cargo.containers?.length || 0}
        />
      </td>
      <td className="h-14 px-3 align-middle">
        <ContainerReturnDate date={item.cargo.return_due_date} mixed={item.cargo.return_due_mixed} />
      </td>
      <td className="h-14 max-w-[16rem] px-3 align-middle">
        <PendingRoute item={item} />
      </td>
      <td className="h-14 px-3 align-middle">
        <AwaitingOrderStatus />
      </td>
      <td className="h-14 whitespace-nowrap px-3 align-middle text-[12px] text-slate-500">
        {formatTransportDate(item.created_at)}
      </td>
      <td className="h-14 px-3 align-middle">
        <div className="flex items-center justify-end gap-1 whitespace-nowrap">
          <CreateOrderLink item={item} />
        </div>
      </td>
    </tr>
  )
}

export function MobilePendingShipmentCard({ item }: { item: TransportWorkQueueItem }) {
  const urgent = isUrgentPriority(item.priority)
  return (
    <div
      className={cn('space-y-2 px-3 py-3', urgent ? 'bg-red-50/60' : 'bg-sky-50/40')}
      data-testid="pending-shipment-card"
    >
      <div className="flex items-start justify-between gap-2">
        <PendingIdentity item={item} />
        <AwaitingOrderStatus />
      </div>
      {item.bl_number ? (
        <LtrText className="truncate text-[12.5px] text-slate-600" title={item.bl_number}>
          {item.bl_number}
        </LtrText>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-700">
        <span className="truncate">{partyName(item)}</span>
        <span className="text-slate-300">·</span>
        <ShipmentModeBadge mode={item.shipment_mode} />
        <ContainerCountCell
          isContainerCargo={item.cargo.is_container_cargo}
          count={item.cargo.containers_count || item.cargo.containers?.length || 0}
        />
      </div>
      <PendingRoute item={item} />
      <div className="flex items-center justify-between pt-0.5">
        <p className="text-[12px] text-slate-500">{formatTransportDate(item.created_at)}</p>
        <CreateOrderLink item={item} />
      </div>
    </div>
  )
}

function PendingIdentity({ item }: { item: TransportWorkQueueItem }) {
  const urgent = isUrgentPriority(item.priority)
  const label = item.transaction_number?.trim() || `#${item.shipment_id}`
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <Link
        to={`/transport/shipments/${item.shipment_id}/edit`}
        className={cn(
          'inline-block max-w-[10rem] truncate font-bold hover:underline',
          urgent ? 'text-[15px] text-brand-red-dark' : 'text-sm text-navy-700'
        )}
        title={label}
      >
        <span dir="ltr" className="inline-block [unicode-bidi:isolate]">
          {label}
        </span>
      </Link>
      <span
        className="inline-flex shrink-0 items-center rounded bg-sky-600 px-1.5 py-px text-[10px] font-semibold text-white"
        data-testid="pending-new-badge"
      >
        {t('جديد')}
      </span>
      <PriorityBadge priority={item.priority} />
    </div>
  )
}

/** Pending, not a problem — steel like the other waiting states. */
function AwaitingOrderStatus() {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
      {t('بانتظار أمر نقل')}
    </span>
  )
}

function CreateOrderLink({ item }: { item: TransportWorkQueueItem }) {
  return (
    <Can permission={TRANSPORT_ORDER_PERMISSIONS.store}>
      <Link
        to={`/transport/work-queue/${item.shipment_id}/create-order`}
        className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-navy-200 bg-white px-2 text-[12px] font-medium text-navy-700 hover:border-navy-300 hover:bg-navy-50"
        data-testid="pending-create-order"
      >
        <ClipboardList className="h-3 w-3" />
        {t('إنشاء أمر نقل')}
      </Link>
    </Can>
  )
}

/** Port (or yard / pickup city) → delivery city, as the order rows show it. */
function PendingRoute({ item }: { item: TransportWorkQueueItem }) {
  const port = workQueuePortName(item.port_of_entry)
  const pickup =
    port ||
    placeName(item.delivery.pickup_yard) ||
    placeName(item.delivery.pickup_city) ||
    t('غير محدد')
  const delivery = placeName(item.delivery.delivery_city) || t('غير محدد')
  return (
    <p className="flex min-w-0 items-center text-[13px] leading-5 text-slate-700" title={`${pickup} → ${delivery}`}>
      {port ? <Anchor className="me-1 h-3 w-3 shrink-0 text-sky-700" /> : null}
      <span className="truncate">{pickup}</span>
      <span className="mx-1 shrink-0 text-slate-300">←</span>
      <span className="truncate">{delivery}</span>
    </p>
  )
}

function placeName(place?: { name_ar?: string | null; name_en?: string | null } | null): string | null {
  return place?.name_ar?.trim() || place?.name_en?.trim() || null
}

function partyName(item: TransportWorkQueueItem): string {
  return item.client?.name_ar?.trim() || item.client?.name_en?.trim() || '—'
}
