import type { TransportWorkItemStatus } from '../types/transportWorkQueue.type'
import { t } from '@/i18n/t'

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

export const TRANSPORT_WORK_QUEUE_PERMISSIONS = {
  index: 'transport-work-queue.index',
  show: 'transport-work-queue.show',
  markWorking: 'transport-work-queue.mark-working',
  setExpectedDeparture: 'transport-work-queue.set-expected-departure',
} as const

export const TRANSPORT_SHIPMENT_PERMISSIONS = {
  store: 'transport-shipments.store',
  update: 'transport-shipments.update',
} as const

export const TRANSPORT_WORK_ITEM_STATUS_OPTIONS = [
  { value: 'new' as const, label: 'جديدة' },
  { value: 'working' as const, label: 'جاري العمل' },
]

export const TRANSPORT_WORK_ITEM_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'كل الحالات' },
  ...TRANSPORT_WORK_ITEM_STATUS_OPTIONS.map((option) => ({
    value: option.value,
    label: option.label,
  })),
]

export function getTransportWorkItemStatusLabel(
  status: TransportWorkItemStatus | string | null | undefined
): string {
  if (!status) return '—'
  return (
    t(TRANSPORT_WORK_ITEM_STATUS_OPTIONS.find((option) => option.value === status)?.label ??
    String(status))
  )
}

export function getTransportWorkItemStatusVariant(
  status: TransportWorkItemStatus | string | null | undefined
): BadgeVariant {
  switch (status) {
    case 'new':
      return 'info'
    case 'working':
      return 'navy'
    default:
      return 'neutral'
  }
}
