import { t } from '@/i18n/t'

/**
 * Central Arabic labels for notification/activity event types.
 * Never show the raw event_type string to employees when a mapping exists.
 */

export const EVENT_TYPE_LABELS: Record<string, string> = {
  shipment_created: 'تم إنشاء الشحنة',
  shipment_assigned: 'تم تعيين الشحنة',
  shipment_stage_changed: 'تم نقل الشحنة إلى مرحلة أخرى',
  shipment_status_changed: 'تم تحديث حالة الشحنة',
  shipment_override_used: 'تم تجاوز متطلبات المرحلة',
  shipment_closed: 'تم إغلاق الشحنة',
  shipment_settled: 'تم تسوية الشحنة (تحصيل كل الفواتير)',
  shipment_cancelled: 'تم إلغاء الشحنة',
  shipment_ready_for_transport: 'الشحنة جاهزة للنقل',
  shipment_transferred_to_transport: 'شحنة محوّلة إلى النقل',
  transport_work_started: 'بدأ العمل على الشحنة في النقل',
  transport_expected_departure_set: 'تم تحديد موعد الخروج المتوقع',
  transport_expected_departure_updated: 'تم تحديث موعد الخروج المتوقع',
  transport_order_created: 'تم إنشاء أمر النقل',
  transport_order_planning_changed: 'تم تحديث تخطيط أمر النقل',
  transport_trip_created: 'تم إنشاء رحلة النقل',
  transport_trip_heading_to_pickup: 'جاري التوجه للاستلام',
  transport_trip_in_transit: 'الشحنة في الطريق',
  transport_trip_delivered: 'تم تسليم الشحنة',
  transport_trip_completed: 'اكتمل النقل',
  transport_trip_cancelled: 'تم إلغاء رحلة النقل',
  transport_order_completed: 'اكتمل أمر النقل',
  transport_status_changed: 'تم تحديث حالة نقل شحنتك',
  transport_trip_arrived: 'وصلت الشحنة لموقع التسليم',
  transport_trip_port_exited: 'خرجت الشحنة من الميناء',
  transport_trip_status_changed: 'تم تحديث حالة الرحلة',
  transport_trip_started: 'بدأت الرحلة',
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
  shipment_ready_for_accounts: 'الشحنة جاهزة للحسابات',
  shipment_finished_without_transport: 'تم إنهاء التخليص بدون نقل',
  shipment_transport_not_required: 'تخليص فقط — النقل غير مطلوب',
  shipment_bayan_added: 'تم إضافة رقم البيان',
  shipment_bayan_changed: 'تم تعديل رقم البيان',
  shipment_clearance_status_changed: 'تم تغيير حالة التخليص',
  shipment_ready_for_release: 'الشحنة جاهزة للفسح',
  shipment_vessel_status_changed: 'تم تحديث حالة وصول الشحنة',
  shipment_storage_started: 'بدأت الأرضيات',
  shipment_storage_stopped: 'تم إيقاف الأرضيات',
  shipment_storage_start_date_changed: 'تم تعديل تاريخ بداية الأرضيات',
  shipment_charge_created: 'تم إضافة رسم',
  shipment_charge_invoice_uploaded: 'تم إرفاق فاتورة رسم',
  shipment_charge_status_changed: 'تم تحديث حالة الرسم',
  charge_paid: 'تم سداد الرسم',
  payment_request_created: 'طلب سداد جديد',
  payment_request_paid: 'تم سداد الفاتورة',
  payment_request_cancelled: 'تم إلغاء طلب الصرف',
  shipment_delivery_place_updated: 'تم تحديث مكان التسليم',
  delivery_order_updated: 'تم تحديث إذن التسليم',
  shipment_representative_work_available: 'شحنة جديدة للمندوب',
  delivery_order_linked: 'تم ربط إذن التسليم',
  representative_work_completed: 'تم استكمال عمل المندوب',
  document_uploaded: 'تم رفع مستند',
  document_requirement_updated: 'تم تحديث متطلب مستند',
  invoice_issued: 'تم إصدار فاتورة عميل',
  invoice_collected: 'تم تحصيل فاتورة عميل',
  expense_submitted: 'تم تسجيل مصروف نقل',
  todo_assigned: 'تم تعيين مهمة',
  container_return_deadline_approaching: 'موعد رجوع الحاوية يقترب',
  container_return_deadline_final_day: 'اليوم الأخير لرجوع الحاوية',
  container_return_deadline_overdue: 'تجاوز موعد رجوع الحاوية',
  container_extension_request_created: 'تم إنشاء طلب تمديد حاوية',
  container_extension_request_stale: 'طلب تمديد ينتظر الإجراء',
  container_extension_awaiting_confirmation: 'طلب تمديد بانتظار تأكيد الوكيل',
  container_extension_confirmed: 'تم تأكيد تمديد الحاوية',
  container_extension_invoice_uploaded: 'تم إرفاق فاتورة تمديد',
  container_extension_invoice_payment_pending: 'فاتورة تمديد بانتظار السداد',
  container_empty_returned: 'تم رجوع الحاوية',
}

const SNAKE_WORD_AR: Record<string, string> = {
  shipment: 'الشحنة',
  created: 'تم الإنشاء',
  assigned: 'تم التعيين',
  changed: 'تم التغيير',
  updated: 'تم التحديث',
  uploaded: 'تم الرفع',
  paid: 'تم السداد',
  started: 'بدأت',
  stopped: 'تم الإيقاف',
}

function titleCaseWords(value: string): string {
  return value
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

/** Human label for an event type. Never returns the raw snake_case code. */
export function getEventTypeLabel(eventType: string | null | undefined): string {
  if (!eventType?.trim()) return t('تحديث')
  const key = eventType.trim()
  if (t(EVENT_TYPE_LABELS[key])) return t(EVENT_TYPE_LABELS[key])
  const words = key.split('_').filter(Boolean)
  const translated = words.map((word) => t(SNAKE_WORD_AR[word])).filter(Boolean)
  if (translated.length === words.length && translated.length > 0) {
    return translated.join(' ')
  }
  return titleCaseWords(key)
}
