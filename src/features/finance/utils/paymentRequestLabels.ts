import type { PaidFrom, PaymentRequestStatus } from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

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
    return t(PAYMENT_REQUEST_STATUS_LABELS[status as PaymentRequestStatus])
  }
  return t('غير معروف')
}

export const PAYMENT_REQUEST_ERROR_MESSAGES: Record<string, string> = {
  'logistics.payment_request.already_paid': 'تم تسجيل سداد هذا الطلب مسبقاً',
  'logistics.payment_request.invoice_required': 'لا يمكن السداد بدون فاتورة',
  'logistics.payment_request.charge_not_in_shipment': 'تعذر ربط طلب السداد بالرسم',
  'logistics.payment_request.client_responsibility_no_finance_task':
    'هذا الرسم على العميل ولا يظهر في قائمة الحسابات',
  'logistics.payment_request.duplicate_active': 'يوجد طلب سداد معلّق لهذا الرسم',
  'logistics.payment_request.amount_required': 'يجب إدخال مبلغ السداد',
  'logistics.payment_request.account_required': 'يجب اختيار حساب الصندوق أو البنك',
  'logistics.payment_request.confirm_not_found': 'بعض طلبات السداد غير موجودة',
  'logistics.payment_request.confirm_not_pending': 'يمكن تأكيد الطلبات المعلقة فقط',
  'finance.account_not_found': 'الحساب غير موجود',
  'finance.account_not_posting': 'يجب اختيار حساب ترحيل نشط (وليس حساباً رئيسياً)',
  'finance.account_must_be_cash_or_bank_child': 'يجب أن يكون الحساب تحت الصندوق أو البنك',
  'logistics.charge_paid_immutable': 'لا يمكن تعديل رسم مسدد',
}
