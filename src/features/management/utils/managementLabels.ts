import {
  ACTIVE_SHIPMENT_STAGES,
  MANAGEMENT_DEPARTMENT_CODES,
  MANAGEMENT_EXCEPTION_CATEGORIES,
  MANAGEMENT_EXCEPTION_CODES,
  MANAGEMENT_EXCEPTION_SEVERITIES,
  SEARCH_ENTITY_TYPES,
  type ActiveShipmentStage,
  type ManagementDepartmentCode,
  type ManagementExceptionCategory,
  type ManagementExceptionCode,
  type ManagementExceptionSeverity,
  type SearchEntityType,
  type ShipmentStage,
} from '../types/management.type'
import { t } from '@/i18n/t'
import { localizedName } from '@/i18n/locale'

export const STAGE_LABELS: Record<ShipmentStage, string> = {
  operation: 'التشغيل',
  entry: 'الإدخال',
  follow_up: 'المتابعة',
  transport: 'النقل',
  yard: 'الساحة',
  closure: 'جاهزة للحسابات',
  closed: 'مغلقة',
  settled: 'مسوّاة',
  cancelled: 'ملغاة',
}

export const DEPARTMENT_LABELS: Record<ManagementDepartmentCode, string> = {
  operation: 'التشغيل',
  entry: 'الإدخال',
  customer_service: 'خدمة العملاء',
  representative: 'المندوبون',
  accounts: 'الحسابات',
  transport: 'النقل',
}

export const SEVERITY_LABELS: Record<ManagementExceptionSeverity, string> = {
  critical: 'حرج',
  high: 'مرتفع',
  medium: 'متوسط',
  low: 'منخفض',
}

export const SEVERITY_RANK: Record<ManagementExceptionSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
}

export const CATEGORY_LABELS: Record<ManagementExceptionCategory, string> = {
  assignment: 'الإسناد',
  entry: 'الإدخال',
  follow_up: 'المتابعة',
  charges: 'الرسوم',
  delivery_order: 'إذن التسليم',
  transport: 'النقل',
  integrity: 'سلامة البيانات',
}

export const EXCEPTION_CODE_LABELS: Record<ManagementExceptionCode, string> = {
  OPERATION_UNASSIGNED: 'الشحنة بدون موظف عمليات مسؤول',
  ENTRY_UNASSIGNED: 'الشحنة بدون موظف إدخال مسؤول',
  FOLLOW_UP_UNASSIGNED: 'الشحنة بدون موظف متابعة مسؤول',
  ENTRY_INELIGIBLE_ASSIGNEE: 'الموظف الحالي غير مؤهل لمرحلة الإدخال',
  ENTRY_AGING_ATTENTION: 'الشحنة في مرحلة الإدخال منذ فترة وتحتاج متابعة',
  FOLLOW_UP_RECIPIENT_PHONE_MISSING: 'رقم المستلم غير مكتمل',
  FOLLOW_UP_DELIVERY_LOCATION_MISSING: 'بيانات التسليم غير مكتملة',
  REQUIRED_CHARGE_INCOMPLETE: 'رسوم الشركة المطلوبة غير مكتملة',
  COMPANY_PAYMENT_PENDING: 'يوجد مبلغ مطلوب من الشركة لم يتم تأكيد سداده',
  DELIVERY_ORDER_INCOMPLETE: 'إذن التسليم غير مكتمل',
  TRANSPORT_QUEUE_AGING_ATTENTION: 'الشحنة في انتظار بدء إجراءات النقل منذ فترة',
  TRANSPORT_DELIVERED_AWAITING_POD: 'تم التسليم ولا يزال إثبات التسليم مطلوبًا',
  TRANSPORT_ORDER_DRAFT_LEFTOVER: 'أمر النقل ما زال في حالة مسودة',
  ASSIGNEE_INACTIVE: 'الشحنة مسندة لموظف غير نشط',
  ASSIGNEE_DEPARTMENT_MISMATCH: 'الموظف المسؤول لا يتبع القسم الصحيح',
  REPRESENTATIVE_UNASSIGNED: 'غير مسند لمندوب',
  REPRESENTATIVE_COVERAGE_MISMATCH: 'المندوب خارج نطاق التغطية',
}

export const EXCEPTION_REASON_LABELS: Record<string, string> = {
  operation_requires_assignee: 'تحتاج إلى موظف عمليات',
  entry_requires_assignee: 'تحتاج إلى موظف إدخال',
  follow_up_requires_assignee: 'تحتاج إلى موظف متابعة',
  entry_assignee_not_eligible: 'الموظف غير مؤهل للإدخال',
  entry_aging_attention: 'تحتاج متابعة في الإدخال',
  recipient_phone_missing: 'رقم المستلم غير مكتمل',
  delivery_location_missing: 'موقع التسليم غير مكتمل',
  required_company_charge_incomplete: 'رسوم الشركة غير مكتملة',
  company_payment_request_pending: 'سداد الشركة معلّق',
  delivery_order_not_linked: 'إذن التسليم غير مرتبط',
  transport_queue_aging_attention: 'انتظار بدء النقل',
  delivered_trip_awaiting_pod: 'إثبات التسليم مطلوب',
  transport_order_still_draft: 'أمر النقل ما زال مسودة',
  current_assignee_inactive: 'الموظف المسؤول غير نشط',
  assignee_department_incompatible_with_stage: 'القسم لا يطابق المرحلة',
  representative_unassigned: 'غير مسند لمندوب',
  representative_coverage_mismatch: 'المندوب خارج نطاق التغطية',
  REPRESENTATIVE_UNASSIGNED: 'غير مسند لمندوب',
  REPRESENTATIVE_COVERAGE_MISMATCH: 'المندوب خارج نطاق التغطية',
}

export const SEARCH_ENTITY_LABELS: Record<SearchEntityType, string> = {
  shipment: 'الشحنات',
  client: 'العملاء',
  transport_order: 'أوامر النقل',
  trip: 'الرحلات',
  driver: 'السائقون',
  vehicle: 'المركبات',
  invoice: 'الفواتير',
}

export const SEARCH_ENTITY_SINGULAR: Record<SearchEntityType, string> = {
  shipment: 'شحنة',
  client: 'عميل',
  transport_order: 'أمر نقل',
  trip: 'رحلة',
  driver: 'سائق',
  vehicle: 'مركبة',
  invoice: 'فاتورة',
}

export const SEARCH_GROUP_ORDER = [
  'shipments',
  'clients',
  'transport_orders',
  'trips',
  'drivers',
  'vehicles',
  'invoices',
] as const

export type SearchGroupKey = (typeof SEARCH_GROUP_ORDER)[number]

export const SEARCH_GROUP_TO_ENTITY: Record<SearchGroupKey, SearchEntityType> = {
  shipments: 'shipment',
  clients: 'client',
  transport_orders: 'transport_order',
  trips: 'trip',
  drivers: 'driver',
  vehicles: 'vehicle',
  invoices: 'invoice',
}

function labelFromRecord<T extends string>(
  record: Record<T, string>,
  value: string | null | undefined,
  fallback?: string
): string {
  if (!value) return fallback ?? '—'
  if (value in record) return t(record[value as T])
  return fallback ?? value
}

export function getStageLabel(stage: string | null | undefined): string {
  return labelFromRecord(STAGE_LABELS, stage)
}

export function getDepartmentLabel(
  code: string | null | undefined,
  nameAr?: string | null,
  nameEn?: string | null
): string {
  const fromApi = localizedName({ name_ar: nameAr, name_en: nameEn })
  if (fromApi !== '—') return fromApi
  if (code && code in DEPARTMENT_LABELS) {
    return t(DEPARTMENT_LABELS[code as ManagementDepartmentCode])
  }
  return code || t('غير محدد')
}

export function getSeverityLabel(severity: string | null | undefined): string {
  return labelFromRecord(SEVERITY_LABELS, severity)
}

export function getCategoryLabel(category: string | null | undefined): string {
  return labelFromRecord(CATEGORY_LABELS, category)
}

export function getExceptionTitle(code: string | null | undefined): string {
  return labelFromRecord(EXCEPTION_CODE_LABELS, code, t('حالة تحتاج متابعة'))
}

export function getExceptionReasonLabel(reason: string | null | undefined): string {
  if (!reason) return '—'
  return t(EXCEPTION_REASON_LABELS[reason]) ?? getExceptionTitle(reason)
}

export function getSearchEntityLabel(entityType: string | null | undefined): string {
  return labelFromRecord(SEARCH_ENTITY_SINGULAR, entityType, t('نتيجة'))
}

export function getSearchGroupLabel(group: SearchGroupKey): string {
  return t(SEARCH_ENTITY_LABELS[SEARCH_GROUP_TO_ENTITY[group]])
}

export function isKnownExceptionCode(code: string): code is ManagementExceptionCode {
  return (MANAGEMENT_EXCEPTION_CODES as readonly string[]).includes(code)
}

export function isKnownSeverity(value: string): value is ManagementExceptionSeverity {
  return (MANAGEMENT_EXCEPTION_SEVERITIES as readonly string[]).includes(value)
}

export function isKnownCategory(value: string): value is ManagementExceptionCategory {
  return (MANAGEMENT_EXCEPTION_CATEGORIES as readonly string[]).includes(value)
}

export function isActiveStage(stage: string): stage is ActiveShipmentStage {
  return (ACTIVE_SHIPMENT_STAGES as readonly string[]).includes(stage)
}

export function isKnownDepartment(code: string): code is ManagementDepartmentCode {
  return (MANAGEMENT_DEPARTMENT_CODES as readonly string[]).includes(code)
}

export function isKnownSearchEntity(value: string): value is SearchEntityType {
  return (SEARCH_ENTITY_TYPES as readonly string[]).includes(value)
}

export const DEPARTMENT_DISPLAY_ORDER: readonly string[] = [
  'operation',
  'entry',
  'customer_service',
  'representative',
  'transport',
  'accounts',
]
