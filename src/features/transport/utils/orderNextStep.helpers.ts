import { t } from '@/i18n/t'
import type { TransportOrderStatus } from '../types/transportOrder.type'
import type { TransportTrip } from '../types/transportTrip.type'
import type { TransportContainerProgressSummary } from '../types/transportTripContainer.type'

/** The order's journey, in order. */
export const ORDER_STAGES = ['order', 'preparation', 'moving', 'delivery', 'pod', 'completed'] as const
export type OrderStage = (typeof ORDER_STAGES)[number]

export const ORDER_STAGE_LABELS: Record<OrderStage, string> = {
  order: 'أمر النقل',
  preparation: 'التجهيز',
  moving: 'في الطريق',
  delivery: 'التسليم',
  pod: 'إثبات التسليم',
  completed: 'مكتمل',
}

export type OrderNextAction =
  | { kind: 'workspace'; label: string }
  | { kind: 'create_trip'; label: string }
  | { kind: 'open_trip'; label: string; tripId: number }

export interface OrderNextStep {
  stage: OrderStage
  cancelled: boolean
  title: string
  description: string
  tone: 'action' | 'progress' | 'done' | 'muted'
  action: OrderNextAction | null
}

const MOVING_TRIP_STATUSES = new Set([
  'heading_to_pickup',
  'at_pickup',
  'loaded',
  'port_exited',
  'in_transit',
  'arrived',
  'at_yard',
])

const PLANNING_ORDER_STATUSES = new Set<string>(['ready', 'assigned', 'in_progress'])

function cancelledStep(): OrderNextStep {
  return {
    stage: 'order',
    cancelled: true,
    title: t('أمر النقل ملغي'),
    description: t('لا توجد خطوات تشغيل لهذا الأمر.'),
    tone: 'muted',
    action: null,
  }
}

function completedStep(description: string): OrderNextStep {
  return {
    stage: 'completed',
    cancelled: false,
    title: t('اكتمل النقل'),
    description,
    tone: 'done',
    action: null,
  }
}

/**
 * Container orders run per container on the containers screen. The stage is
 * the earliest one any container is still in.
 */
export function resolveContainerOrderNextStep(
  status: TransportOrderStatus | string,
  summary: TransportContainerProgressSummary | null | undefined,
  fallbackTotal: number
): OrderNextStep {
  if (status === 'cancelled') return cancelledStep()
  const workspace = { kind: 'workspace', label: t('تشغيل الحاويات') } as const

  if (!summary) {
    if (status === 'completed') return completedStep(t('اكتمل أمر النقل.'))
    return {
      stage: 'preparation',
      cancelled: false,
      title: t('الخطوة التالية: تشغيل الحاويات'),
      description:
        fallbackTotal > 0
          ? `${fallbackTotal} ${t('حاوية على هذا الأمر. جهّز كل حاوية (سائق ومركبة ووجهة) من شاشة تشغيل الحاويات.')}`
          : t('جهّز الحاويات من شاشة تشغيل الحاويات.'),
      tone: 'action',
      action: workspace,
    }
  }

  const total = summary.total_containers || fallbackTotal
  const waiting = (summary.unplanned_containers ?? 0) + (summary.planned_containers ?? 0)
  const moving =
    (summary.assigned_containers ?? 0) + (summary.moving_containers ?? 0) + (summary.at_yard_containers ?? 0)
  const delivered = summary.delivered_containers ?? 0
  const completed = summary.completed_containers ?? 0

  if (total === 0) {
    return {
      stage: 'order',
      cancelled: false,
      title: t('لا توجد حاويات على الأمر'),
      description: t('راجع حاويات الشحنة؛ بدونها لا يمكن بدء التشغيل.'),
      tone: 'muted',
      action: null,
    }
  }

  if (waiting > 0) {
    return {
      stage: 'preparation',
      cancelled: false,
      title: `${t('الخطوة التالية: تجهيز')} ${waiting} ${t('حاوية')}`,
      description: t('لكل حاوية: اختر السائق والمركبة والوجهة من شاشة تشغيل الحاويات.'),
      tone: 'action',
      action: workspace,
    }
  }

  if (moving > 0) {
    return {
      stage: 'moving',
      cancelled: false,
      title: `${moving} ${t('حاوية في الطريق')}`,
      description: t('حدّث حالة كل حاوية عند وصولها من شاشة تشغيل الحاويات.'),
      tone: 'progress',
      action: workspace,
    }
  }

  if (delivered > 0) {
    return {
      stage: 'pod',
      cancelled: false,
      title: `${t('الخطوة التالية: إثبات التسليم لـ')} ${delivered} ${t('حاوية')}`,
      description: t('ارفع نسخة إثبات التسليم (POD) الموقعة لكل حاوية تم تسليمها.'),
      tone: 'action',
      action: workspace,
    }
  }

  if (completed >= total) {
    return completedStep(t('كل الحاويات سُلّمت وأُثبت تسليمها.'))
  }

  return {
    stage: 'moving',
    cancelled: false,
    title: t('متابعة تشغيل الحاويات'),
    description: t('افتح شاشة تشغيل الحاويات لمعرفة حالة كل حاوية.'),
    tone: 'progress',
    action: workspace,
  }
}

function podFinalized(trip: TransportTrip): boolean {
  if (trip.pod_required === false) return true
  return trip.pod_status === 'finalized'
}

/** Non-container orders run as trips on the order's trips tab. */
export function resolveTripOrderNextStep(
  status: TransportOrderStatus | string,
  trips: TransportTrip[],
  canCreateTrip: boolean
): OrderNextStep {
  if (status === 'cancelled') return cancelledStep()

  const active = trips.filter((trip) => trip.status !== 'cancelled')

  if (active.length === 0) {
    if (status === 'completed') return completedStep(t('اكتمل أمر النقل.'))
    return {
      stage: 'preparation',
      cancelled: false,
      title: t('الخطوة التالية: إنشاء رحلة'),
      description: t('حدد السائق والمركبة وموعد البدء لتنفيذ هذا الأمر.'),
      tone: 'action',
      action:
        canCreateTrip && PLANNING_ORDER_STATUSES.has(status)
          ? { kind: 'create_trip', label: t('إنشاء رحلة') }
          : null,
    }
  }

  const planned = active.find((trip) => trip.status === 'planned' || trip.status === 'assigned')
  if (planned) {
    return {
      stage: 'preparation',
      cancelled: false,
      title: t('الرحلة مخططة — ابدأ التنفيذ'),
      description: t('افتح الرحلة لتأكيد السائق والمركبة وبدء التوجه للاستلام.'),
      tone: 'action',
      action: { kind: 'open_trip', label: t('فتح الرحلة'), tripId: planned.id },
    }
  }

  const moving = active.find((trip) => MOVING_TRIP_STATUSES.has(trip.status))
  if (moving) {
    return {
      stage: 'moving',
      cancelled: false,
      title: t('الشحنة في الطريق'),
      description: t('حدّث حالة الرحلة عند الوصول والتسليم.'),
      tone: 'progress',
      action: { kind: 'open_trip', label: t('متابعة الرحلة'), tripId: moving.id },
    }
  }

  const awaitingPod = active.find(
    (trip) => (trip.status === 'delivered' || trip.status === 'completed') && !podFinalized(trip)
  )
  if (awaitingPod) {
    return {
      stage: 'pod',
      cancelled: false,
      title: t('الخطوة التالية: إثبات التسليم'),
      description: t('ارفع نسخة إثبات التسليم (POD) الموقعة من المستلم.'),
      tone: 'action',
      action: { kind: 'open_trip', label: t('رفع إثبات التسليم'), tripId: awaitingPod.id },
    }
  }

  return completedStep(
    status === 'completed' ? t('اكتمل أمر النقل.') : t('كل الرحلات سُلّمت وأُثبت تسليمها.')
  )
}
