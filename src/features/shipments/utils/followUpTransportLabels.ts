import { getEventTypeLabel } from '@/lib/eventLabels'
import {
  getContainerOperationalTone,
  type ContainerOperationalTone,
} from '@/features/transport/utils/containerWorkspace.helpers'
import {
  podBusinessState,
  type PodBusinessState,
} from '@/features/transport/utils/transportPod.helpers'
import type { TransportPod } from '@/features/transport/types/transportPod.type'
import type { ShipmentActivityLog } from '../types/activity.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

/** Follow-up facing operational status — never expose backend enums. */
export type FollowUpTransportStatus =
  | 'not_started'
  | 'planned'
  | 'heading'
  | 'in_transit'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'in_operation'

export const FOLLOW_UP_TRANSPORT_STATUS_LABEL: Record<FollowUpTransportStatus, string> = {
  not_started: 'لم يبدأ النقل',
  planned: 'مخطط للنقل',
  heading: 'جاري التوجه للاستلام',
  in_transit: 'الشحنة في الطريق',
  delivered: 'تم التسليم',
  completed: 'اكتمل النقل',
  cancelled: 'ملغاة',
  in_operation: 'قيد التشغيل',
}

export function followUpUnitStatusLabel(
  progressStatus: string,
  tripStatus?: string | null
): string {
  const tone = getContainerOperationalTone(progressStatus, tripStatus)
  switch (tone) {
    case 'planned':
      return t(FOLLOW_UP_TRANSPORT_STATUS_LABEL.planned)
    case 'heading':
      return t(FOLLOW_UP_TRANSPORT_STATUS_LABEL.heading)
    case 'transit':
      return t(FOLLOW_UP_TRANSPORT_STATUS_LABEL.in_transit)
    case 'at_yard':
      return t('في الساحة')
    case 'delivered':
      return t(FOLLOW_UP_TRANSPORT_STATUS_LABEL.delivered)
    case 'completed':
      return t(FOLLOW_UP_TRANSPORT_STATUS_LABEL.completed)
    case 'cancelled':
      return t(FOLLOW_UP_TRANSPORT_STATUS_LABEL.cancelled)
    default:
      return t('لم يتم التخطيط')
  }
}

export function followUpPodLabel(state: PodBusinessState): string {
  switch (state) {
    case 'ready_to_print':
      return t('جاهزة للطباعة')
    case 'awaiting_proof':
      return t('بانتظار إثبات التسليم')
    case 'confirmed':
      return t('تم إثبات التسليم')
    default:
      return '—'
  }
}

export function followUpPodState(
  pod: TransportPod | null | undefined,
  tripStatus?: string | null,
  progressPodStatus?: string | null
): PodBusinessState {
  if (pod) return podBusinessState(pod, tripStatus)
  if (!progressPodStatus || progressPodStatus === 'none') return 'none'
  if (progressPodStatus === 'finalized') return 'confirmed'
  if (tripStatus === 'delivered' || tripStatus === 'completed') return 'awaiting_proof'
  return 'ready_to_print'
}

export function followUpDriverName(driver?: {
  name?: string | null
  name_ar?: string | null
} | null): string {
  return driver?.name?.trim() || driver?.name_ar?.trim() || '—'
}

export function followUpVehicleLabel(vehicle?: {
  vehicle_code?: string | null
  plate_number?: string | null
  plate_key?: string | null
} | null): string {
  if (!vehicle) return '—'
  const code = vehicle.vehicle_code?.trim()
  const plate = (vehicle.plate_key ?? vehicle.plate_number)?.trim()
  if (code && plate) return `${code} · ${plate}`
  return code || plate || '—'
}

export function formatFollowUpRelativeTime(
  value: string | null | undefined,
  nowMs = Date.now()
): string {
  if (!value) return '—'
  const then = new Date(value).getTime()
  if (Number.isNaN(then)) return '—'
  const diffSec = Math.max(0, Math.floor((nowMs - then) / 1000))
  if (diffSec < 60) return t('الآن')
  const minutes = Math.floor(diffSec / 60)
  if (minutes < 60) return `منذ ${minutes.toLocaleString(getDateLocale())} دقيقة`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `منذ ${hours.toLocaleString(getDateLocale())} ساعة`
  const days = Math.floor(hours / 24)
  if (days < 30) return `منذ ${days.toLocaleString(getDateLocale())} يوم`
  return new Date(value).toLocaleString(getDateLocale())
}

export function formatFollowUpCompactDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return '—'
  const date = parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
  const time = parsed.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  return `${date} ${time}`
}

export function formatFollowUpShortDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return '—'
  const date = parsed.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' })
  const time = parsed.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  return `${date} ${time}`
}

const TRANSPORT_ACTIVITY_EXACT = new Set([
  'shipment_transferred_to_transport',
  'shipment_ready_for_transport',
])

/** Important Follow-up transport trail events (exclude expense noise). */
export function isFollowUpTransportActivity(eventType: string | null | undefined): boolean {
  if (!eventType) return false
  if (TRANSPORT_ACTIVITY_EXACT.has(eventType)) return true
  if (!eventType.startsWith('transport_')) return false
  if (eventType.startsWith('transport_expense')) return false
  return true
}

const TRIP_STATUS_EVENT_LABEL: Record<string, string> = {
  heading_to_pickup: 'بدأ التوجه للاستلام',
  in_transit: 'الشحنة في الطريق',
  delivered: 'تم التسليم',
  completed: 'اكتمل النقل',
  cancelled: 'تم إلغاء رحلة النقل',
  planned: 'تم تخطيط الرحلة',
}

const FOLLOW_UP_TRANSPORT_EVENT_LABEL: Record<string, string> = {
  shipment_transferred_to_transport: 'تم تحويل الشحنة إلى النقل',
  shipment_ready_for_transport: 'الشحنة جاهزة للنقل',
  transport_work_started: 'بدأ العمل على الشحنة في النقل',
  transport_expected_departure_set: 'تم تحديد موعد الخروج المتوقع',
  transport_expected_departure_updated: 'تم تحديث موعد الخروج المتوقع',
  transport_order_created: 'تم إنشاء أمر النقل',
  transport_order_planning_changed: 'تم تحديث تخطيط أمر النقل',
  transport_order_completed: 'اكتمل أمر النقل',
  transport_trip_created: 'تم إنشاء رحلة النقل',
  transport_trip_container_attached: 'تم ربط الحاوية بالرحلة',
  transport_trip_container_detached: 'تم فصل الحاوية عن الرحلة',
  transport_trip_driver_assigned: 'تم تعيين السائق',
  transport_trip_driver_changed: 'تم تغيير السائق',
  transport_trip_vehicle_assigned: 'تم تعيين المركبة',
  transport_trip_vehicle_changed: 'تم تغيير المركبة',
  transport_pod_created: 'تم تجهيز إثبات التسليم',
  transport_pod_template_created: 'تم تجهيز نموذج إثبات التسليم',
  transport_pod_updated: 'تم تحديث إثبات التسليم',
  transport_pod_finalized: 'تم إثبات التسليم',
  transport_pod_linked_to_trip: 'تم ربط إثبات التسليم بالرحلة',
  transport_pod_signed_uploaded: 'تم رفع النسخة الموقعة',
  transport_pod_signed_replaced: 'تم استبدال النسخة الموقعة',
  transport_pod_pdf_generated: 'تم تجهيز ملف إثبات التسليم للطباعة',
  transport_trip_heading_to_pickup: 'جاري التوجه للاستلام',
  transport_trip_in_transit: 'الشحنة في الطريق',
  transport_trip_delivered: 'تم التسليم',
  transport_trip_completed: 'اكتمل النقل',
  transport_trip_cancelled: 'تم إلغاء رحلة النقل',
}

export function followUpTransportEventLabel(
  item: ShipmentActivityLog,
  relatedContainer?: string | null
): string {
  const type = item.event_type
  const container =
    relatedContainer?.trim() ||
    (typeof item.metadata?.container_number === 'string'
      ? item.metadata.container_number.trim()
      : '')

  if (type === 'transport_trip_status_changed') {
    const toStatus =
      (typeof item.new_value === 'string' && item.new_value) ||
      (typeof item.metadata?.to_status === 'string' ? item.metadata.to_status : null)
    if (toStatus && t(TRIP_STATUS_EVENT_LABEL[toStatus])) {
      return t(TRIP_STATUS_EVENT_LABEL[toStatus])
    }
  }

  if (
    (type === 'transport_trip_driver_assigned' || type === 'transport_trip_vehicle_assigned') &&
    container
  ) {
    return type === 'transport_trip_driver_assigned'
      ? `تم تعيين السائق للحاوية ${container}`
      : `تم تعيين المركبة للحاوية ${container}`
  }

  if (t(FOLLOW_UP_TRANSPORT_EVENT_LABEL[type])) {
    return t(FOLLOW_UP_TRANSPORT_EVENT_LABEL[type])
  }

  return getEventTypeLabel(type)
}

export function followUpTransportEventContainer(
  item: ShipmentActivityLog,
  containerByTripId?: Map<number, string>
): string | null {
  const meta = item.metadata
  if (!meta) return null
  if (typeof meta.container_number === 'string' && meta.container_number.trim()) {
    return meta.container_number.trim()
  }
  if (typeof item.new_value === 'string' && item.field === 'trip_container' && item.new_value.trim()) {
    return item.new_value.trim()
  }
  if (typeof item.old_value === 'string' && item.field === 'trip_container' && item.old_value.trim()) {
    return item.old_value.trim()
  }
  const tripId =
    typeof meta.transport_trip_id === 'number'
      ? meta.transport_trip_id
      : typeof meta.trip_id === 'number'
        ? meta.trip_id
        : null
  if (tripId != null && containerByTripId?.has(tripId)) {
    return containerByTripId.get(tripId) ?? null
  }
  return null
}

export function toneToFollowUpStatus(tone: ContainerOperationalTone): FollowUpTransportStatus {
  switch (tone) {
    case 'heading':
      return 'heading'
    case 'transit':
      return 'in_transit'
    case 'at_yard':
      return 'in_operation'
    case 'delivered':
      return 'delivered'
    case 'completed':
      return 'completed'
    case 'cancelled':
      return 'cancelled'
    case 'planned':
      return 'planned'
    default:
      return 'not_started'
  }
}
