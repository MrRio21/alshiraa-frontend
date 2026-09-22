import { getEventTypeLabel } from '@/lib/eventLabels'
import type { ChargePaymentStatus } from '../types/clearanceWorkflow.type'
import type { FollowUpLookupStatus } from '../types/followUp.type'
import { t } from '@/i18n/t'

/** Vessel lookup English names → employee-facing Arabic. Never show enum/IDs. */
export const VESSEL_STATUS_LABELS: Record<string, string> = {
  'not arrived': 'لم تصل',
  arrived: 'وصلت',
  'not discharged': 'لم يتم التفريغ',
  discharged: 'تم التفريغ',
}

export const CHARGE_PAYMENT_STATUS_UI_LABELS: Record<ChargePaymentStatus, string> = {
  pending: 'غير مسدد',
  payment_requested: 'بانتظار السداد',
  paid: 'مسدد',
  cancelled: 'ملغي',
}

export const FOLLOW_UP_CHARGE_CODE_LABELS: Record<string, string> = {
  customs_duty: 'الرسوم الجمركية',
  delivery_order_fee: 'رسوم إذن التسليم',
  labor_charges: 'الأجور/المناولة',
  port_fee: 'رسوم الموانئ',
  sal_fee: 'رسوم SAL',
  bulk_depot_fee: 'رسوم الإيداع/الفرط',
  cutting_fee: 'رسوم القص/التقطيع',
  storage_fee: 'رسوم الأرضيات',
  demurrage: 'رسوم التأخير',
  clearance_fee: 'رسوم التخليص',
  transport_fee: 'رسوم النقل',
  other: 'رسم آخر',
}

export const READINESS_CODE_LABELS: Record<string, string> = {
  STAGE_FOLLOW_UP: 'الشحنة في مرحلة المتابعة',
  CLEARANCE_READY_FOR_CLEARANCE: 'الشحنة جاهزة للفسح',
  CLEARANCE_NOT_READY: 'الشحنة لم تصبح جاهزة للفسح',
  COMPANY_CHARGES_PAID: 'رسوم الشركة مسددة',
  REQUIRED_CHARGE_MISSING: 'رسم مطلوب غير مسجّل',
  REQUIRED_CHARGE_NOT_PAID: 'رسوم الشركة لم تُسدّد',
  DELIVERY_ORDER_LINKED: 'إذن التسليم مربوط',
  DELIVERY_ORDER_NOT_LINKED: 'إذن التسليم غير مربوط',
  RECIPIENT_PHONE: 'رقم المستلم موجود',
  RECIPIENT_PHONE_MISSING: 'رقم المستلم غير موجود',
  DELIVERY_LOCATION: 'تم تحديد مكان التسليم',
  DELIVERY_LOCATION_MISSING: 'يجب تحديد مكان التسليم',
  CUTTING_COMPLETED: 'بيانات التقطيع مكتملة',
  CUTTING_NOT_COMPLETED: 'بيانات التقطيع غير مكتملة',
  stage_follow_up: 'الشحنة في مرحلة المتابعة',
  clearance_ready_for_clearance: 'الشحنة جاهزة للفسح',
  company_charges_paid: 'رسوم الشركة مسددة',
  recipient_phone: 'رقم المستلم موجود',
  delivery_location: 'تم تحديد مكان التسليم',
  delivery_order_linked: 'إذن التسليم مربوط',
}

export const ACTIVITY_FIELD_LABELS: Record<string, string> = {
  clearance_status_id: 'حالة التخليص',
  vessel_status_id: 'حالة الوصول',
  follow_up_expected_arrival_at: 'تاريخ الوصول المتوقع',
  has_storage_fees: 'الأرضيات',
  storage_start_date: 'تاريخ بداية الأرضيات',
  delivery_city_id: 'مدينة التسليم',
  location_url: 'رابط موقع التسليم',
  recipient_phone: 'رقم المستلم',
  recipient_name: 'اسم المستلم',
  payment_status: 'حالة السداد',
  current_stage: 'المرحلة',
  current_assignee_id: 'المسؤول',
  bayan_number: 'رقم البيان',
  delivery_order_status: 'حالة إذن التسليم',
  delivery_order_number: 'رقم إذن التسليم',
  container_return_email: 'صورة رجوع الحاوية',
  container_return_date: 'موعد رجوع الحاوية',
  eir: 'صورة رجوع الحاوية',
  eir_email: 'صورة رجوع الحاوية',
  status: 'حالة إذن التسليم',
  delivery_order_agent_id: 'وكيل إذن التسليم',
  agent_id: 'وكيل إذن التسليم',
  broker_id: 'الوسيط',
  delivery_order_issued_at: 'تاريخ إصدار الإذن',
  issued_at: 'تاريخ إصدار الإذن',
  delivery_order_expires_at: 'تاريخ انتهاء الإذن',
  expires_at: 'تاريخ انتهاء الإذن',
  delivery_order_linked_at: 'تاريخ ربط الإذن',
  linked_at: 'تاريخ ربط الإذن',
  delivery_order_notes: 'الملاحظات',
  notes: 'الملاحظات',
  cutting_status: 'حالة التقطيع',
  payment_request_status: 'حالة طلب السداد',
  charge_payment_status: 'حالة سداد الرسم',
}

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/[_-]+/g, ' ')
}

export function lookupDisplayName(
  status: FollowUpLookupStatus | { name_ar?: string; name_en?: string | null; name?: string } | null | undefined
): string {
  if (!status) return '—'
  return status.name_ar?.trim() || status.name?.trim() || status.name_en?.trim() || '—'
}

export function vesselStatusLabel(
  status:
    | FollowUpLookupStatus
    | { name_ar?: string; name_en?: string | null; name?: string }
    | null
    | undefined
): string {
  if (!status) return '—'
  const english = status.name_en?.trim() || status.name?.trim() || ''
  const mapped = t(VESSEL_STATUS_LABELS[normalizeKey(english)])
  if (mapped) return mapped
  const arabic = status.name_ar?.trim()
  if (arabic) return arabic
  if (english) {
    const fromEnglish = t(VESSEL_STATUS_LABELS[normalizeKey(english)])
    if (fromEnglish) return fromEnglish
  }
  return lookupDisplayName(status)
}

export function chargePaymentStatusLabel(status: string | null | undefined): string {
  if (!status) return '—'
  if (status in CHARGE_PAYMENT_STATUS_UI_LABELS) {
    return t(CHARGE_PAYMENT_STATUS_UI_LABELS[status as ChargePaymentStatus])
  }
  return t('غير مسدد')
}

export function chargeTypeLabel(code: string | null | undefined, fallback?: string | null): string {
  if (!code) return fallback?.trim() || t('رسم')
  return t(FOLLOW_UP_CHARGE_CODE_LABELS[code]) ?? fallback?.trim() ?? t('رسم')
}

export function readinessCodeLabel(code: string, message?: string): string {
  if (t(READINESS_CODE_LABELS[code])) return t(READINESS_CODE_LABELS[code])
  if (message && !/[A-Za-z_]{3,}/.test(message)) return message
  return getEventTypeLabel(code)
}

export function activityFieldLabel(field: string): string {
  return t(ACTIVITY_FIELD_LABELS[field]) ?? field.replace(/_/g, ' ')
}

export { getEventTypeLabel }
