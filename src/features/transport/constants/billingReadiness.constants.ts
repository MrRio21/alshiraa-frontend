import { t } from '@/i18n/t'
/**
 * Central mapping for GET /transport-orders/{id}/billing-readiness codes.
 * Labels only — readiness itself is never computed on the frontend.
 */
export const BILLING_READINESS_REQUIREMENT_LABELS: Record<string, string> = {
  order_not_completed: 'الأمر غير مكتمل',
  customer_price_missing: 'يوجد حاويات لم يتم تحديد سعر النقل لها بعد',
  open_trips_exist: 'توجد رحلات مفتوحة غير مكتملة',
  no_completed_trip: 'لا توجد رحلة مكتملة',
  containers_incomplete: 'لم يكتمل نقل جميع الحاويات المطلوبة',
  pod_missing: 'يوجد إثبات تسليم مفقود',
  pod_not_finalized: 'يوجد إثبات تسليم غير معتمد',
  pending_expenses: 'يوجد مصروف قيد المراجعة',
}

export const BILLING_READINESS_UNKNOWN_LABEL = 'متطلب إضافي من النظام'

export function isKnownBillingRequirement(code: string): boolean {
  return Object.prototype.hasOwnProperty.call(BILLING_READINESS_REQUIREMENT_LABELS, code)
}

export function getBillingRequirementLabel(code: string): string {
  return t(BILLING_READINESS_REQUIREMENT_LABELS[code]) ?? BILLING_READINESS_UNKNOWN_LABEL
}

export function getBillingRequirementDisplay(code: string): {
  label: string
  debugCode?: string
} {
  if (isKnownBillingRequirement(code)) {
    return { label: t(BILLING_READINESS_REQUIREMENT_LABELS[code]) }
  }

  return {
    label: BILLING_READINESS_UNKNOWN_LABEL,
    debugCode: import.meta.env.DEV ? code : undefined,
  }
}
