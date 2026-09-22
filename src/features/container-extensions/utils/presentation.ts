import { t } from '@/i18n/t'
import { STAGE_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { ShipmentStage } from '@/features/shipments/types/shipment.type'
import type {
  ChargePaymentStatus,
  ContainerExtensionContainer,
  ContainerExtensionConfirmation,
  ContainerExtensionInvoice,
  ContainerExtensionItemStatus,
  ContainerExtensionRequest,
  ContainerExtensionRequestItem,
  ContainerExtensionRequestStatus,
  ContainerExtensionWorkspaceShipment,
  NamedParty,
  PaymentRequestStatus,
  PaymentResponsibility,
} from '../types/containerExtension.type'
import { calendarDaysUntil, formatCalendarDate, resolveReturnDueDate, todayDateOnly } from './dates'

export const REQUEST_STATUS_LABELS: Record<ContainerExtensionRequestStatus, string> = {
  new: 'طلب جديد',
  requested: 'تم طلب التمديد',
  confirmed: 'تم تأكيد التمديد',
  resolved: 'تمت المعالجة',
}

export const ITEM_STATUS_LABELS: Record<ContainerExtensionItemStatus, string> = {
  pending: 'بانتظار الوكيل',
  confirmed: 'تم تأكيد التمديد',
  returned: 'تم رجوع الحاوية',
}

export type DeadlineUrgency = 'returned' | 'overdue' | 'final_day' | 'due_soon' | 'ok' | 'none'

export type UrgencyTone = 'danger' | 'warning' | 'info' | 'success' | 'neutral'

export function partyName(party: NamedParty | null | undefined): string {
  if (!party) return '—'
  return party.name_ar?.trim() || party.name?.trim() || party.name_en?.trim() || party.code?.trim() || '—'
}

export function workspaceRepresentativeName(
  shipment: Pick<ContainerExtensionWorkspaceShipment, 'assigned_representative' | 'assigned_representative_id'>
): string {
  const name = partyName(shipment.assigned_representative)
  if (name !== '—') return name
  if (shipment.assigned_representative_id) return t('مسند لمندوب')
  return t('غير مسند لمندوب')
}

export function requestStatusLabel(status: string | null | undefined): string {
  if (!status) return '—'
  const mapped = REQUEST_STATUS_LABELS[status as ContainerExtensionRequestStatus]
  return mapped ? t(mapped) : t(status)
}

export function itemStatusLabel(status: string | null | undefined): string {
  if (!status) return '—'
  const mapped = ITEM_STATUS_LABELS[status as ContainerExtensionItemStatus]
  return mapped ? t(mapped) : t(status)
}

export function stageLabel(stage: string | null | undefined): string {
  if (!stage) return '—'
  const mapped = STAGE_LABELS[stage as ShipmentStage]
  return mapped ? t(mapped) : t(stage)
}

export function deadlineUrgency(
  deadline: string | null | undefined,
  options?: { emptyReturned?: boolean; today?: string }
): DeadlineUrgency {
  if (options?.emptyReturned) return 'returned'
  const days = calendarDaysUntil(deadline, options?.today ?? todayDateOnly())
  if (days == null) return 'none'
  if (days < 0) return 'overdue'
  if (days === 0) return 'final_day'
  if (days <= 3) return 'due_soon'
  return 'ok'
}

export function deadlineUrgencyLabel(
  deadline: string | null | undefined,
  options?: { emptyReturned?: boolean; today?: string }
): string {
  const urgency = deadlineUrgency(deadline, options)
  const days = calendarDaysUntil(deadline, options?.today ?? todayDateOnly())
  switch (urgency) {
    case 'returned':
      return t('تم رجوع الحاوية')
    case 'overdue':
      return t('متأخر')
    case 'final_day':
      return t('آخر يوم')
    case 'due_soon':
      return t(`متبقي ${days ?? 0} أيام`)
    case 'ok':
      return days != null ? t(`متبقي ${days} أيام`) : t('موعد الرجوع قائم')
    default:
      return t('لا يوجد موعد رجوع')
  }
}

export function urgencyTone(urgency: DeadlineUrgency): UrgencyTone {
  if (urgency === 'overdue') return 'danger'
  if (urgency === 'final_day' || urgency === 'due_soon') return 'warning'
  if (urgency === 'returned') return 'success'
  if (urgency === 'ok') return 'info'
  return 'neutral'
}

export function formatReturnDeadlineLine(deadline: string | null | undefined): string {
  if (!deadline) return t('لا يوجد موعد رجوع')
  return `${t('موعد الرجوع:')} ${formatCalendarDate(deadline)}`
}

export function earliestOpenReturnDeadline(
  shipment: Pick<ContainerExtensionWorkspaceShipment, 'nearest_return_deadline'>,
  containers?: ContainerExtensionContainer[]
): string | null {
  const fromContainers = (containers ?? [])
    .filter((container) => !container.empty_returned)
    .map((container) => resolveReturnDueDate(container))
    .filter((value): value is string => Boolean(value))
    .sort()
  return fromContainers[0] ?? shipment.nearest_return_deadline ?? null
}

export function isContainerEligibleForExtension(container: ContainerExtensionContainer): boolean {
  return !container.empty_returned && !container.has_unresolved_extension_request
}

export function pendingRequestItems(request: ContainerExtensionRequest): ContainerExtensionRequestItem[] {
  return (request.containers ?? []).filter((item) => item.item_status === 'pending')
}

export function confirmationItems(
  request: ContainerExtensionRequest,
  confirmationId: number
): ContainerExtensionRequestItem[] {
  return (request.containers ?? []).filter((item) => item.confirmation_id === confirmationId)
}

export function transportLooksCompleted(
  transport?: ContainerExtensionWorkspaceShipment['transport'] | null,
  containerStatus?: string | null
): boolean {
  const orderStatus = transport?.latest_order_status?.toLowerCase() ?? ''
  const workStatus = transport?.work_item_status?.toLowerCase() ?? ''
  const container = containerStatus?.toLowerCase() ?? ''
  if (['completed', 'delivered', 'finalized'].some((value) => orderStatus.includes(value))) {
    return true
  }
  if (['completed', 'delivered'].some((value) => workStatus.includes(value))) return true
  return ['with_customer', 'empty', 'returned', 'closed'].includes(container)
}

export function containerStateLines(
  container: ContainerExtensionContainer,
  options?: { today?: string; transport?: ContainerExtensionWorkspaceShipment['transport'] | null }
): { label: string; tone: UrgencyTone }[] {
  const lines: { label: string; tone: UrgencyTone }[] = []
  if (container.empty_returned) {
    lines.push({ label: t('تم رجوع الحاوية'), tone: 'success' })
    if (container.empty_returned_on) {
      lines.push({
        label: `${t('تاريخ الرجوع:')} ${formatCalendarDate(container.empty_returned_on)}`,
        tone: 'success',
      })
    }
    if (container.empty_returned_by) {
      lines.push({
        label: `${t('أكّد الرجوع:')} ${partyName(container.empty_returned_by)}`,
        tone: 'neutral',
      })
    }
    return lines
  }

  const returnDueDate = resolveReturnDueDate(container)
  lines.push({
    label: formatReturnDeadlineLine(returnDueDate),
    tone: 'neutral',
  })

  const urgency = deadlineUrgency(returnDueDate, {
    emptyReturned: false,
    today: options?.today,
  })
  if (urgency === 'overdue' || urgency === 'final_day' || urgency === 'due_soon') {
    lines.push({ label: deadlineUrgencyLabel(returnDueDate, options), tone: urgencyTone(urgency) })
  }

  const active = container.active_extension_request ?? container.unresolved_extension_request
  if (active?.status === 'new') {
    lines.push({ label: t('تم طلب التمديد'), tone: 'warning' })
  } else if (active?.status === 'requested') {
    lines.push({ label: t('بانتظار الوكيل'), tone: 'warning' })
  }

  const confirmedUntil = container.latest_confirmed_extension?.confirmed_until
  if (confirmedUntil && confirmedUntil !== returnDueDate) {
    lines.push({
      label: `${t('تم التمديد حتى')} ${formatCalendarDate(confirmedUntil)}`,
      tone: 'info',
    })
  } else if (confirmedUntil && !active) {
    lines.push({
      label: `${t('تم التمديد حتى')} ${formatCalendarDate(confirmedUntil)}`,
      tone: 'info',
    })
  }

  if (transportLooksCompleted(options?.transport, container.current_status)) {
    lines.push({
      label: t('تم التسليم للعميل — رجوع الحاوية ما زال مفتوحًا'),
      tone: 'warning',
    })
  }

  return lines
}

export function shipmentUrgencyReasons(
  shipment: ContainerExtensionWorkspaceShipment,
  today?: string
): { label: string; tone: UrgencyTone }[] {
  const reasons: { label: string; tone: UrgencyTone }[] = []
  const deadlineUrgencyValue = deadlineUrgency(shipment.nearest_return_deadline, { today })
  if (shipment.overdue_containers_count > 0 || deadlineUrgencyValue === 'overdue') {
    reasons.push({ label: t('متأخر'), tone: 'danger' })
  } else if (deadlineUrgencyValue === 'final_day') {
    reasons.push({ label: t('آخر يوم'), tone: 'warning' })
  } else if (shipment.due_within_3_days_count > 0 || deadlineUrgencyValue === 'due_soon') {
    reasons.push({
      label: deadlineUrgencyLabel(shipment.nearest_return_deadline, { today }),
      tone: 'warning',
    })
  }
  if (shipment.new_extension_requests_count > 0) {
    reasons.push({ label: t('طلب تمديد ينتظر الإجراء'), tone: 'warning' })
  }
  if (shipment.requested_extension_requests_count > 0) {
    reasons.push({ label: t('بانتظار تأكيد الوكيل'), tone: 'warning' })
  }
  if (shipment.pending_extension_payment_count > 0) {
    reasons.push({ label: t('فاتورة تمديد بانتظار السداد'), tone: 'warning' })
  }
  return reasons
}

export function compactShipmentSummary(
  shipment: Pick<
    ContainerExtensionWorkspaceShipment,
    | 'due_within_3_days_count'
    | 'overdue_containers_count'
    | 'new_extension_requests_count'
    | 'requested_extension_requests_count'
    | 'pending_extension_payment_count'
  >
): string {
  const parts: string[] = []
  if (shipment.due_within_3_days_count > 0) {
    parts.push(`${shipment.due_within_3_days_count} ${t('خلال 3 أيام')}`)
  }
  if (shipment.overdue_containers_count > 0) {
    parts.push(`${shipment.overdue_containers_count} ${t('متأخرة')}`)
  }
  if (shipment.new_extension_requests_count > 0) {
    parts.push(`${shipment.new_extension_requests_count} ${t('طلب جديد')}`)
  }
  if (shipment.requested_extension_requests_count > 0) {
    parts.push(`${shipment.requested_extension_requests_count} ${t('بانتظار الوكيل')}`)
  }
  if (shipment.pending_extension_payment_count > 0) {
    parts.push(`${shipment.pending_extension_payment_count} ${t('بانتظار السداد')}`)
  }
  return parts.join(' · ')
}

export function affectedContainerCount(shipment: ContainerExtensionWorkspaceShipment): number {
  return Math.max(
    shipment.overdue_containers_count + shipment.due_within_3_days_count,
    shipment.new_extension_requests_count + shipment.requested_extension_requests_count,
    shipment.pending_extension_payment_count
  )
}

function normalizeResponsibility(value: string | null | undefined): PaymentResponsibility | null {
  if (value === 'company' || value === 'client') return value
  return null
}

function normalizeChargePayment(value: string | null | undefined): ChargePaymentStatus | null {
  if (value === 'pending' || value === 'payment_requested' || value === 'paid' || value === 'cancelled') {
    return value
  }
  return null
}

function normalizePaymentRequest(value: string | null | undefined): PaymentRequestStatus | null {
  if (value === 'pending' || value === 'paid' || value === 'cancelled') return value
  return null
}

export function invoicePaymentLabel(invoice: ContainerExtensionInvoice): string {
  const responsibility = normalizeResponsibility(invoice.payment_responsibility)
  if (responsibility === 'client') return t('السداد على العميل')

  const requestStatus = normalizePaymentRequest(invoice.payment_request?.status)
  const chargeStatus = normalizeChargePayment(invoice.payment_status)

  if (requestStatus === 'paid' || chargeStatus === 'paid') return t('تم السداد')
  if (requestStatus === 'cancelled' || chargeStatus === 'cancelled') return t('طلب السداد ملغى')
  if (requestStatus === 'pending' || chargeStatus === 'payment_requested') {
    return t('طلب السداد تم إنشاؤه')
  }
  return t('بانتظار السداد')
}

export function invoiceDisplayName(invoice: ContainerExtensionInvoice): string {
  return invoice.invoice_number?.trim() || invoice.original_name?.trim() || t('فاتورة تمديد')
}

export function formatAmount(value: string | number | null | undefined): string | null {
  if (value == null || value === '') return null
  const numeric = typeof value === 'number' ? value : Number(value)
  if (Number.isNaN(numeric)) return String(value)
  return numeric.toLocaleString('ar-EG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

export function confirmationFileActionLabel(): string {
  return t('عرض التأكيد')
}

export const URGENT_CARD_CONFIG = [
  {
    key: 'overdue_containers',
    label: 'حاويات متأخرة',
    filter: { urgent_only: true as const, extension_request_status: '' as const },
  },
  {
    key: 'due_within_3_days_containers',
    label: 'حاويات خلال آخر 3 أيام',
    filter: { urgent_only: true as const, extension_request_status: '' as const },
  },
  {
    key: 'new_requests',
    label: 'طلبات تمديد جديدة',
    filter: { urgent_only: false as const, extension_request_status: 'new' as const },
  },
  {
    key: 'requested_awaiting_confirmation',
    label: 'بانتظار تأكيد الوكيل',
    filter: { urgent_only: false as const, extension_request_status: 'requested' as const },
  },
  {
    key: 'pending_extension_payments',
    label: 'فواتير تمديد بانتظار السداد',
    filter: { urgent_only: true as const, extension_request_status: '' as const },
  },
] as const

export function requestHasPendingItems(request: ContainerExtensionRequest): boolean {
  return pendingRequestItems(request).length > 0
}

export function requestContainersLabel(request: ContainerExtensionRequest): string {
  const numbers = (request.containers ?? [])
    .map((item) => item.container_number?.trim())
    .filter(Boolean) as string[]
  return numbers.length ? numbers.join(' · ') : t('لا توجد حاويات')
}

export function confirmationContainersLabel(
  request: ContainerExtensionRequest,
  confirmation: ContainerExtensionConfirmation
): string {
  const numbers = confirmationItems(request, confirmation.id)
    .map((item) => item.container_number?.trim())
    .filter(Boolean) as string[]
  return numbers.length ? numbers.join(' · ') : t('حاويات مؤكدة')
}
