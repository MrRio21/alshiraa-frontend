import type { ShipmentStage } from '../types/shipment.type'
import type {
  AssignmentType,
  ChargePaymentStatus,
  CustomsPaymentStatus,
  DeliveryOrderStatus,
  DocumentRequirementStatus,
  InspectionStatus,
  PaymentRequestStatus,
  PaymentResponsibility,
} from '../types/clearanceWorkflow.type'
import { t } from '@/i18n/t'
import { BILLING_READINESS_REQUIREMENT_LABELS } from '@/features/transport/constants/billingReadiness.constants'

export const ASSIGNMENT_TYPE_LABELS: Record<AssignmentType, string> = {
  automatic: 'تلقائي',
  manual: 'يدوي',
  temporary: 'مؤقت',
  client_default: 'افتراضي العميل',
}

export const CUSTOMS_PAYMENT_LABELS: Record<CustomsPaymentStatus, string> = {
  pending: 'غير مدفوع',
  paid: 'مدفوع',
}

export const INSPECTION_STATUS_LABELS: Record<InspectionStatus, string> = {
  not_required: 'غير مطلوب',
  pending: 'قيد الانتظار',
  inspection: 'قيد الفحص',
  completed: 'مكتمل',
}

export const DOCUMENT_REQUIREMENT_STATUS_LABELS: Record<DocumentRequirementStatus, string> = {
  missing: 'ناقص',
  uploaded: 'مرفوع',
  reviewed: 'مراجع',
  not_required: 'غير مطلوب',
}

export const DELIVERY_ORDER_STATUS_LABELS: Record<DeliveryOrderStatus, string> = {
  not_started: 'لم يبدأ',
  invoice_pending: 'بانتظار الفاتورة',
  payment_pending: 'بانتظار الدفع',
  paid: 'مدفوع',
  linking_pending: 'بانتظار الربط',
  linked: 'مربوط',
  expired: 'منتهي',
}

export const CHARGE_PAYMENT_STATUS_LABELS: Record<ChargePaymentStatus, string> = {
  pending: 'غير مسدد',
  payment_requested: 'بانتظار السداد',
  paid: 'مسدد',
  cancelled: 'ملغي',
}

export const PAYMENT_RESPONSIBILITY_LABELS: Record<PaymentResponsibility, string> = {
  client: 'العميل',
  company: 'الشركة',
}

export const PAYMENT_REQUEST_STATUS_LABELS: Record<PaymentRequestStatus, string> = {
  pending: 'معلق',
  paid: 'مدفوع',
  cancelled: 'ملغى',
}

/** Known requirement / readiness codes returned by Backend — employee-facing only. */
export const REQUIREMENT_CODE_LABELS: Record<string, string> = {
  bayan_final: 'بيان نهائي',
  customs_fees_paid: 'الرسوم الجمركية مسددة',
  port_fees_paid: 'رسوم الميناء مسددة',
  sal_fee_paid: 'رسوم SAL مسددة',
  cutting_fee_paid: 'رسوم التقطيع مسددة',
  delivery_order_linked: 'إذن التسليم مربوط',
  receiver_details_completed: 'بيانات المستلم مكتملة',
  required_documents_completed: 'المستندات المطلوبة مكتملة',
  STAGE_FOLLOW_UP: 'الشحنة في مرحلة المتابعة',
  CLEARANCE_READY_FOR_CLEARANCE: 'الشحنة جاهزة للفسح',
  COMPANY_CHARGES_PAID: 'رسوم الشركة مسددة',
  DELIVERY_ORDER_LINKED: 'إذن التسليم مربوط',
  RECIPIENT_PHONE: 'رقم المستلم موجود',
  DELIVERY_LOCATION: 'تم تحديد مكان التسليم',
  REQUIRED_CHARGE_MISSING: 'رسم مطلوب غير مسجّل',
  REQUIRED_CHARGE_NOT_PAID: 'رسوم الشركة لم تُسدّد',
  DELIVERY_ORDER_NOT_LINKED: 'إذن التسليم غير مربوط',
  RECIPIENT_PHONE_MISSING: 'رقم المستلم غير موجود',
  DELIVERY_LOCATION_MISSING: 'يجب تحديد مكان التسليم',
  CLEARANCE_NOT_READY: 'الشحنة لم تصبح جاهزة للفسح',
  CUTTING_NOT_COMPLETED: 'بيانات التقطيع غير مكتملة',
  CUTTING_COMPLETED: 'بيانات التقطيع مكتملة',
  stage_follow_up: 'الشحنة في مرحلة المتابعة',
  clearance_ready_for_clearance: 'الشحنة جاهزة للفسح',
  company_charges_paid: 'رسوم الشركة مسددة',
  recipient_phone: 'رقم المستلم موجود',
  delivery_location: 'تم تحديد مكان التسليم',
}

/**
 * Stage-transfer codes. Handing a file to accounts or closing it is gated on
 * the transport billing-readiness codes, so those labels apply here too.
 */
export function getRequirementLabel(code: string): string {
  const label = REQUIREMENT_CODE_LABELS[code] ?? BILLING_READINESS_REQUIREMENT_LABELS[code]
  return label ? t(label) : code
}

/** Display-only rename for master-data clearance status labels. */
export function formatClearanceStatusDisplayLabel(
  nameAr?: string | null,
  nameEn?: string | null
): string {
  const ar = nameAr?.trim() ?? ''
  const en = nameEn?.trim() ?? ''
  if (ar === t('جاهزة للتخليص') || /ready\s*for\s*clearance/i.test(en) || /ready\s*for\s*clearance/i.test(ar)) {
    return t('جاهزة للفسح')
  }
  return ar || en || '—'
}

export function normalizeReadinessItems(
  items: Array<string | { code: string; message?: string }> | undefined
): Array<{ code: string; message: string }> {
  if (!items?.length) return []
  return items.map((item) => {
    if (typeof item === 'string') {
      return { code: item, message: getRequirementLabel(item) }
    }
    return {
      code: item.code,
      message: item.message || getRequirementLabel(item.code),
    }
  })
}

export function getReadinessDetailLabel(key: string, value: boolean): string {
  const label = t(REQUIREMENT_CODE_LABELS[key]) ?? key
  return value ? `✓ ${label}` : `✗ ${label}`
}

export const STAGE_TRANSITION_TARGETS: ShipmentStage[] = [
  'operation',
  'entry',
  'follow_up',
  'transport',
  'yard',
  'closure',
  'closed',
  'settled',
  'cancelled',
]

export const ASSIGNMENT_TYPES: AssignmentType[] = [
  'manual',
  'temporary',
  'automatic',
  'client_default',
]

export const DOCUMENT_REQUIREMENT_STATUSES: DocumentRequirementStatus[] = [
  'missing',
  'uploaded',
  'reviewed',
  'not_required',
]

export const DELIVERY_ORDER_STATUSES: DeliveryOrderStatus[] = [
  'not_started',
  'invoice_pending',
  'payment_pending',
  'paid',
  'linking_pending',
  'linked',
  'expired',
]

export const CHARGE_PAYMENT_STATUSES: ChargePaymentStatus[] = [
  'pending',
  'payment_requested',
  'paid',
  'cancelled',
]

export const PAYMENT_REQUEST_STATUSES: PaymentRequestStatus[] = [
  'pending',
  'paid',
  'cancelled',
]

export const CUSTOMS_PAYMENT_STATUSES: CustomsPaymentStatus[] = ['pending', 'paid']
export const INSPECTION_STATUSES: InspectionStatus[] = [
  'not_required',
  'pending',
  'inspection',
  'completed',
]

export const PAYMENT_RESPONSIBILITIES: PaymentResponsibility[] = ['client', 'company']

export const SHIPMENT_DOCUMENT_MAX_BYTES = 20 * 1024 * 1024
