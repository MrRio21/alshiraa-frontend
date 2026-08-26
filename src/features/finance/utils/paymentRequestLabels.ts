import type { PaidFrom, PaymentRequestStatus } from '../types/paymentRequest.type'

export const PAYMENT_REQUEST_STATUS_LABELS: Record<PaymentRequestStatus, string> = {
  pending: 'بانتظار السداد',
  paid: 'مسدد',
  cancelled: 'ملغي',
}

export const PAID_FROM_LABELS: Record<PaidFrom, string> = {
  bank: 'تحويل بنكي',
  cash: 'نقدي',
}

export function paymentRequestStatusLabel(status: string | null | undefined): string {
  if (!status) return '—'
  if (status in PAYMENT_REQUEST_STATUS_LABELS) {
    return PAYMENT_REQUEST_STATUS_LABELS[status as PaymentRequestStatus]
  }
  return 'غير معروف'
}

export const PAYMENT_REQUEST_ERROR_MESSAGES: Record<string, string> = {
  'logistics.payment_request.already_paid': 'تم تسجيل سداد هذا الطلب مسبقاً',
  'logistics.payment_request.invoice_required': 'لا يمكن السداد بدون فاتورة',
  'logistics.payment_request.charge_not_in_shipment': 'تعذر ربط طلب السداد بالرسم',
  'logistics.payment_request.client_responsibility_no_finance_task':
    'هذا الرسم على العميل ولا يظهر في قائمة الحسابات',
  'logistics.payment_request.duplicate_active': 'يوجد طلب سداد معلّق لهذا الرسم',
  'logistics.charge_paid_immutable': 'لا يمكن تعديل رسم مسدد',
}
