import { CARGO_FORM_LABELS, SHIPMENT_MODE_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { CargoForm, ShipmentMode } from '@/features/shipments/types/shipment.type'
import type { TransportOrder } from '../../types/transportOrder.type'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import { formatCargoQuantity, workQueuePortName } from '../../utils/transportWorkQueue.helpers'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

export type WorkQueueTab = 'new' | 'order' | 'working' | 'all'
export type WorkQueueStage = 'new' | 'order' | 'working' | 'completed'

export const WORK_QUEUE_TABS: { value: WorkQueueTab; label: string }[] = [
  { value: 'new', label: 'جديدة' },
  { value: 'order', label: 'أمر النقل' },
  { value: 'working', label: 'قيد التشغيل' },
  { value: 'all', label: 'الكل' },
]

export const WORK_QUEUE_STAGE_LABELS: Record<Exclude<WorkQueueStage, 'completed'>, string> = {
  new: 'جديدة',
  order: 'أمر النقل',
  working: 'قيد التشغيل',
}

export const WORK_QUEUE_STAGE_STYLES: Record<Exclude<WorkQueueStage, 'completed'>, string> = {
  new: 'bg-cyan-50 text-cyan-800',
  order: 'bg-indigo-50 text-indigo-800',
  working: 'bg-amber-50 text-amber-800',
}

export const WORK_QUEUE_MODE_BADGE: Record<ShipmentMode, string> = {
  sea: 'bg-sky-50 text-sky-800',
  land: 'bg-emerald-50 text-emerald-800',
  air: 'bg-violet-50 text-violet-800',
}

export const WORK_QUEUE_MODE_FILTERS: { value: ShipmentMode | ''; label: string; badge?: string }[] = [
  { value: '', label: 'كل الوسائل' },
  { value: 'sea', label: 'بحري', badge: WORK_QUEUE_MODE_BADGE.sea },
  { value: 'land', label: 'بري', badge: WORK_QUEUE_MODE_BADGE.land },
  { value: 'air', label: 'جوي', badge: WORK_QUEUE_MODE_BADGE.air },
]

function hasOperationalTrip(order: TransportOrder | null | undefined): boolean {
  if (!order) return false
  if (order.has_active_trip) return true
  return typeof order.trips_count === 'number' && order.trips_count > 0
}

/**
 * UI-only stage from the already-loaded transport order.
 * Creating a trip is قيد التشغيل, never completed.
 * Completed only when the transport order itself is completed.
 */
export function resolveWorkQueueStage(
  order: TransportOrder | null | undefined
): WorkQueueStage {
  if (order?.status === 'completed') return 'completed'

  if (order?.status === 'in_progress' || hasOperationalTrip(order)) {
    return 'working'
  }

  if (order && order.status !== 'cancelled') {
    return 'order'
  }

  return 'new'
}

export function isActiveWorkQueueStage(stage: WorkQueueStage): boolean {
  return stage !== 'completed'
}

export function matchesWorkQueueTab(stage: WorkQueueStage, tab: WorkQueueTab): boolean {
  if (stage === 'completed') return false
  if (tab === 'all') return true
  return stage === tab
}

export function formatWorkQueueShipmentType(
  mode?: string | null,
  cargoForm?: string | null
): string {
  const modeLabel = mode
    ? (t(SHIPMENT_MODE_LABELS[mode as ShipmentMode]) ?? mode)
    : null
  if (!modeLabel) return '—'

  if (cargoForm === 'container') return `${modeLabel} · حاويات`
  if (cargoForm === 'bulk') return `${modeLabel} · فرط`
  if (cargoForm) {
    const formLabel = t(CARGO_FORM_LABELS[cargoForm as CargoForm]) ?? cargoForm
    return `${modeLabel} · ${formLabel}`
  }
  return modeLabel
}

export function formatWorkQueueContainerCount(item: TransportWorkQueueItem): string {
  if (item.cargo.is_container_cargo) {
    const count = item.cargo.containers_count || item.cargo.containers?.length || 0
    if (!count) return '—'
    if (count === 1) return t('1 حاوية')
    return `${count.toLocaleString(getDateLocale())} حاويات`
  }

  return formatCargoQuantity(item) || '—'
}

export function formatWorkQueueRoute(item: TransportWorkQueueItem): { destination: string; origin: string | null } {
  const destination =
    item.delivery.delivery_city?.name_ar?.trim() ||
    item.delivery.delivery_city?.name_en?.trim() ||
    null
  const origin = workQueuePortName(item.port_of_entry)
  return {
    destination: destination || '—',
    origin,
  }
}

export function parseWorkQueueTab(value: string | null, legacyStatus: string | null): WorkQueueTab {
  if (value === 'new' || value === 'order' || value === 'working' || value === 'all') return value
  if (legacyStatus === 'new') return 'new'
  if (legacyStatus === 'working') return 'working'
  return 'new'
}
