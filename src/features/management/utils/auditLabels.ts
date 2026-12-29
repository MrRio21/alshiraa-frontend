import { formatDateTime } from '@/lib/formatDate'
import {
  AUDIT_ACTIONS,
  AUDIT_CATEGORIES,
  AUDIT_ENTITY_TYPES,
  AUDIT_MODULES,
  AUDIT_SEVERITIES,
  PASSWORD_AUDIT_ACTIONS,
  type AuditAction,
  type AuditCategory,
  type AuditEntityType,
  type AuditModule,
  type AuditSeverity,
} from '../types/audit.type'
import { t } from '@/i18n/t'

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  USER_CREATED: 'إنشاء مستخدم',
  USER_UPDATED: 'تعديل مستخدم',
  USER_DEPARTMENT_CHANGED: 'تغيير قسم موظف',
  USER_YARDS_CHANGED: 'تغيير ساحات مستخدم',
  USER_ACTIVATED: 'تفعيل مستخدم',
  USER_DEACTIVATED: 'إيقاف مستخدم',
  USER_DELETED: 'حذف مستخدم',
  ADMIN_PASSWORD_CHANGED: 'تغيير كلمة مرور مستخدم بواسطة الإدارة',
  USER_PASSWORD_CHANGED: 'تغيير كلمة المرور',
  USER_PASSWORD_RESET: 'إعادة تعيين كلمة المرور',
  USER_ROLE_SYNCED: 'تعديل أدوار المستخدم',
  ROLE_PRIVILEGED_ASSIGNED: 'منح دور إداري حساس',
  ROLE_PRIVILEGED_REMOVED: 'سحب دور إداري حساس',
  PRIVILEGED_ACCESS_DENIED: 'محاولة مرفوضة على حساب أو دور محمي',
  USER_PERMISSIONS_SYNCED: 'تعديل الصلاحيات المباشرة',
  ROLE_CREATED: 'إنشاء دور',
  ROLE_UPDATED: 'تعديل دور',
  ROLE_DELETED: 'حذف دور',
  ROLE_PERMISSIONS_UPDATED: 'تعديل صلاحيات الدور',
  PERMISSION_CREATED: 'إنشاء صلاحية',
  PERMISSION_DELETED: 'حذف صلاحية',
  SHIPMENT_DELETED: 'حذف شحنة',
  SHIPMENT_TRANSACTION_NUMBER_CORRECTED: 'تصحيح رقم المعاملة',
  SHIPMENT_OPERATION_LOCK_OVERRIDDEN: 'تعديل بيانات الشحنة بعد الإغلاق',
  SHIPMENT_STAGE_REQUIREMENTS_OVERRIDDEN: 'تجاوز متطلبات مرحلة',
  FINANCE_SETTINGS_UPDATED: 'تعديل إعدادات الحسابات',
  FISCAL_YEAR_CLOSED: 'إغلاق السنة المالية',
  INVOICE_COLLECTED: 'تحصيل فاتورة',
  PAYMENT_CONFIRMED: 'تأكيد سداد',
  TRANSPORT_ORDER_CANCELLED: 'إلغاء أمر نقل',
  TRANSPORT_TRIP_CANCELLED: 'إلغاء رحلة نقل',
  TRANSPORT_ORDER_DELETED: 'حذف أمر نقل',
  TRANSPORT_TRIP_DELETED: 'حذف رحلة نقل',
  CONTAINER_EMPTY_RETURN_UNDONE: 'إلغاء تأكيد إرجاع فارغ',
  TRANSPORT_EMPTY_RETURN_OVERRIDDEN: 'تجاوز شرط الفوارغ للفوترة',
  TRANSPORT_EMPTY_RETURN_OVERRIDE_REVOKED: 'إلغاء تجاوز شرط الفوارغ',
  TRANSPORT_EXPENSE_APPROVED: 'اعتماد مصروف نقل',
  TRANSPORT_EXPENSE_DELETED: 'حذف مصروف نقل',
  YARD_DELETED: 'حذف ساحة',
  YARD_ZONE_CREATED: 'إضافة منطقة في ساحة',
  YARD_ZONE_UPDATED: 'تعديل منطقة في ساحة',
  YARD_ZONE_DELETED: 'حذف منطقة من ساحة',
  YARD_ENTRY_CREATED: 'تسجيل دخول للساحة',
  YARD_ENTRY_UPDATED: 'تعديل دخول للساحة',
  YARD_ENTRY_MOVED: 'نقل حاوية داخل الساحة',
  YARD_ENTRY_DELETED: 'حذف حركة دخول للساحة',
  YARD_EXIT_DELETED: 'حذف حركة خروج من الساحة',
  YARD_RATE_CREATED: 'إضافة سعر خدمة ساحة',
  YARD_RATE_UPDATED: 'تعديل سعر خدمة ساحة',
  YARD_RATE_DELETED: 'حذف سعر خدمة ساحة',
  YARD_SERVICE_CREATED: 'إضافة خدمة لكتالوج الساحات',
  YARD_SERVICE_UPDATED: 'تعديل خدمة في كتالوج الساحات',
  YARD_SERVICE_DELETED: 'حذف خدمة من كتالوج الساحات',
  YARD_CONTAINER_TYPE_CREATED: 'إضافة نوع حاوية',
  YARD_CONTAINER_TYPE_UPDATED: 'تعديل نوع حاوية',
  YARD_CONTAINER_TYPE_DELETED: 'حذف نوع حاوية',
  YARD_EXIT_CREATED: 'تسجيل خروج من الساحة',
  YARD_EXIT_UPDATED: 'تعديل خروج من الساحة',
  YARD_EXIT_RELEASED: 'تأكيد خروج حاوية من الساحة',
  YARD_ENTRY_SERVICE_ADDED: 'إضافة خدمة لإدخال ساحة',
  YARD_ENTRY_SERVICE_UPDATED: 'تعديل خدمة إدخال ساحة',
  YARD_ENTRY_SERVICE_REMOVED: 'إزالة خدمة من إدخال ساحة',
  CLIENT_CREATED: 'إنشاء عميل',
  CLIENT_UPDATED: 'تعديل عميل',
  CLIENT_DELETED: 'حذف عميل',
  CLIENT_FOLLOW_UP_OFFICER_CHANGED: 'تغيير مسؤول متابعة العميل',
  CLIENT_PORTAL_USER_CHANGED: 'ربط مستخدم بوابة العميل',
  MASTER_DATA_CREATED: 'إضافة بيان أساسي',
  MASTER_DATA_UPDATED: 'تعديل بيان أساسي',
  MASTER_DATA_DELETED: 'حذف بيان أساسي',
  CONTRACT_CREATED: 'إنشاء عقد',
  CONTRACT_UPDATED: 'تعديل عقد',
  CONTRACT_DELETED: 'حذف عقد',
  CONTRACT_RATE_CREATED: 'إضافة سعر عقد',
  CONTRACT_RATE_UPDATED: 'تعديل سعر عقد',
  CONTRACT_RATE_DELETED: 'حذف سعر عقد',
  CONTRACT_DOCUMENT_CREATED: 'إضافة مستند عقد',
  CONTRACT_DOCUMENT_UPDATED: 'تعديل مستند عقد',
  CONTRACT_DOCUMENT_DELETED: 'حذف مستند عقد',
  SETTINGS_UPDATED: 'تعديل الإعدادات',
  SHIPMENT_SERVICE_ADDED: 'إضافة خدمة على شحنة',
  SHIPMENT_SERVICE_UPDATED: 'تعديل خدمة على شحنة',
  SHIPMENT_SERVICE_DELETED: 'حذف خدمة من شحنة',
  SHIPMENT_SERVICE_PRICE_RAISED: 'زيادة سعر خدمة عن سعر العقد',
  ACCOUNT_CREATED: 'إضافة حساب',
  ACCOUNT_UPDATED: 'تعديل حساب',
  ACCOUNT_DELETED: 'حذف حساب',
  JOURNAL_ENTRY_POSTED: 'تسجيل قيد',
  JOURNAL_ENTRY_UPDATED: 'تعديل قيد',
  JOURNAL_ENTRY_CANCELLED: 'إلغاء قيد',
  SHIPMENT_SERVICE_CANCELLED: 'إلغاء خدمة شحنة',
  SERVICE_EXPENSE_ADDED: 'إضافة مصروف على خدمة',
  SERVICE_EXPENSE_UPDATED: 'تعديل مصروف خدمة',
  SERVICE_EXPENSE_CANCELLED: 'إلغاء مصروف خدمة',
  CLIENT_DEPOSIT_ADDED: 'تسجيل سند أمانة عميل',
  CLIENT_DEPOSIT_UPDATED: 'تعديل سند أمانة عميل',
  CLIENT_DEPOSIT_CANCELLED: 'إلغاء سند أمانة عميل',
  PURCHASE_INVOICE_ADDED: 'تسجيل فاتورة مشتريات',
  PURCHASE_INVOICE_UPDATED: 'تعديل فاتورة مشتريات',
  PURCHASE_INVOICE_NOTE_ADDED: 'إشعار على فاتورة مشتريات',
  PURCHASE_INVOICE_CANCELLED: 'إلغاء فاتورة مشتريات',
  CLIENT_INVOICE_ISSUED: 'إصدار فاتورة عميل',
  CLIENT_INVOICE_CANCELLED: 'إلغاء فاتورة عميل',
  CLIENT_INVOICE_NOTE_ADDED: 'إشعار على فاتورة عميل',
  CLIENT_INVOICE_UPDATED: 'تعديل تاريخ استحقاق فاتورة عميل',
  VAT_PERIOD_SETTLED: 'تسوية فترة ضريبية',
  VAT_SETTLEMENT_CANCELLED: 'إلغاء تسوية فترة ضريبية',
  FIXED_ASSET_ADDED: 'إضافة أصل ثابت',
  FIXED_ASSET_UPDATED: 'تعديل بيانات أصل ثابت',
  FIXED_ASSET_CANCELLED: 'إلغاء أصل ثابت',
  DEPRECIATION_POSTED: 'تسجيل إهلاك شهري',
  DEPRECIATION_CANCELLED: 'إلغاء إهلاك شهري',
  ZAKAT_TAX_POSTED: 'تسجيل الزكاة وضريبة الدخل',
  ZAKAT_TAX_CANCELLED: 'إلغاء تسجيل الزكاة وضريبة الدخل',
  YEAR_CLOSED: 'قفل سنة مالية',
  OPENING_BALANCES_SAVED: 'حفظ أرصدة الحسابات الافتتاحية',
  OPENING_BALANCE_ADDED: 'إضافة رصيد افتتاحي',
  OPENING_BALANCE_CANCELLED: 'إلغاء رصيد افتتاحي',
  CASH_TRANSFER_ADDED: 'تسجيل تحويل نقدية',
  CASH_TRANSFER_CANCELLED: 'إلغاء تحويل نقدية',
  GENERAL_RECEIPT_ADDED: 'تسجيل سند قبض عام',
  GENERAL_RECEIPT_CANCELLED: 'إلغاء سند قبض عام',
  FIXED_ASSET_DISPOSED: 'بيع أو تكهين أصل ثابت',
  FIXED_ASSET_DISPOSAL_CANCELLED: 'إلغاء بيع أو تكهين أصل ثابت',
  MANUAL_ENTRY_ADDED: 'تسجيل قيد يدوي',
  MANUAL_ENTRY_CANCELLED: 'إلغاء قيد يدوي',
  PROFIT_DISTRIBUTED: 'توزيع أرباح على الشركاء',
  PROFIT_DISTRIBUTION_CANCELLED: 'إلغاء توزيع أرباح',
  YEAR_REOPENED: 'إعادة فتح سنة مالية',
  CLIENT_RECEIPT_ADDED: 'تسجيل سند قبض',
  CLIENT_RECEIPT_UPDATED: 'تعديل سند قبض',
  CLIENT_RECEIPT_CANCELLED: 'إلغاء سند قبض',
  PAYMENT_VOUCHER_ADDED: 'تسجيل سند صرف',
  PAYMENT_VOUCHER_UPDATED: 'تعديل سند صرف',
  PAYMENT_VOUCHER_CANCELLED: 'إلغاء سند صرف',
  EMPLOYEE_TERMINATED: 'إنهاء خدمة موظف',
  EMPLOYEE_REINSTATED: 'إعادة موظف للخدمة',
  EMPLOYEE_DOCUMENT_UPLOADED: 'رفع مستند موظف',
  EMPLOYEE_DOCUMENT_DELETED: 'حذف مستند موظف',
  EMPLOYEE_CONTRACT_ADDED: 'إضافة عقد موظف',
  EMPLOYEE_CONTRACT_UPDATED: 'تعديل عقد موظف',
  EMPLOYEE_CONTRACT_DELETED: 'حذف عقد موظف',
  DRIVER_PROFILE_UPDATED: 'تعديل بيانات السائق (الرخصة والكارت والتصاريح)',
}

export const AUDIT_SEVERITY_LABELS: Record<AuditSeverity, string> = {
  critical: 'حرج',
  high: 'مرتفع',
  warning: 'تحذير',
  info: 'معلومات',
}

export const AUDIT_CATEGORY_LABELS: Record<AuditCategory, string> = {
  security: 'الأمان',
  users: 'المستخدمون',
  roles_permissions: 'الأدوار والصلاحيات',
  shipments: 'الشحنات',
  finance: 'الحسابات',
  transport: 'النقل',
  yard: 'الساحات',
  clients: 'العملاء',
  master_data: 'البيانات الأساسية',
  contracts: 'العقود',
  settings: 'الإعدادات',
}

export const AUDIT_MODULE_LABELS: Record<AuditModule, string> = {
  auth: 'المستخدمون',
  permission: 'الصلاحيات',
  logistics: 'التخليص',
  finance: 'الحسابات',
  transport: 'النقل',
  yard: 'الساحات',
  masterdata: 'البيانات الأساسية',
  contracts: 'العقود',
  management: 'مركز التحكم',
}

export const AUDIT_ENTITY_LABELS: Record<AuditEntityType, string> = {
  user: 'مستخدم',
  role: 'دور',
  permission: 'صلاحية',
  shipment: 'شحنة',
  client: 'عميل',
  department: 'قسم',
  contract: 'عقد',
  contract_transport_rate: 'سعر نقل',
  contract_document: 'مستند عقد',
  transport_order: 'أمر نقل',
  transport_trip: 'رحلة نقل',
  transport_expense: 'مصروف نقل',
  yard: 'ساحة',
  yard_entry: 'حركة دخول',
  yard_exit: 'حركة خروج',
  yard_service_rate: 'سعر ساحة',
  yard_service: 'خدمة ساحة',
  yard_container_type: 'نوع حاوية',
  agent: 'وكيل',
  broker: 'وسيط',
  supplier: 'مورد',
  freight_forwarder: 'وكيل شحن',
  shipping_line: 'خط شحن',
  port: 'ميناء',
  terminal: 'محطة',
  clearance_status: 'حالة تخليص',
  vessel_status: 'حالة سفينة',
  shipment_status: 'حالة شحنة',
}

export const AUDIT_FIELD_LABELS: Record<string, string> = {
  department_id: 'القسم',
  representative_coverage_area_ids: 'نطاق عمل المندوب',
  assigned_representative_id: 'المندوب المسند',
  assigned_representative: 'المندوب المسند',
  broker_id: 'الوسيط',
  representative_assignment_state: 'حالة إسناد المندوب',
  name: 'الاسم',
  email: 'البريد الإلكتروني',
  status: 'الحالة',
  user_type: 'نوع المستخدم',
  roles: 'الأدوار',
  permissions: 'الصلاحيات',
  transaction_number: 'رقم المعاملة',
  bl_number: 'رقم البوليصة',
  secondary_bl_number: 'H B/L',
  current_stage: 'المرحلة',
  is_active: 'الحالة',
  code: 'الرمز',
  rate: 'السعر',
  amount: 'المبلغ',
  notes: 'ملاحظات',
  reason: 'السبب',
  phone: 'الهاتف',
  follow_up_officer_id: 'مسؤول المتابعة',
  portal_user_id: 'مستخدم البوابة',
  invoice_number: 'رقم الفاتورة',
  order_number: 'رقم الأمر',
  trip_number: 'رقم الرحلة',
  collected_at: 'تاريخ التحصيل',
  closed_at: 'تاريخ الإغلاق',
  year: 'السنة',
  source: 'المصدر',
  actor_type: 'نوع المنفّذ',
  shipment_activity_log_id: 'سجل نشاط الشحنة',
  privileged_roles: 'الأدوار الحساسة',
  client_id: 'معرّف العميل',
  yard_id: 'معرّف الساحة',
  yard_slot_id: 'معرّف المكان',
  slot_level: 'الدور',
  place: 'المكان',
  entry_type: 'نوع الدخول',
  cargo_type: 'النوع',
  container_type_id: 'معرّف نوع الحاوية',
  container_load: 'حالة الحاوية',
  condition_status: 'حالة الحمولة',
  is_hazardous: 'مواد خطرة',
  is_refrigerated: 'مبردة',
  needs_special_handling: 'تحتاج مناولة خاصة',
  item_description: 'وصف الحمولة',
  driver_id_image_name: 'صورة هوية السائق',
  released_to_name: 'اسم المستلم',
  released_to_phone: 'هاتف المستلم',
  unpaid: 'خرجت قبل السداد',
  entry_number: 'كود الدخول',
  yard_name: 'الساحة',
  client_name: 'العميل',
  entered_at: 'وقت الدخول',
  exited_at: 'وقت الخروج',
  released_at: 'تأكيد الخروج',
  over_credit_limit: 'تجاوز حد الائتمان',
  credit_days: 'أيام الائتمان',
  credit_limit: 'حد الائتمان',
  expected_exit_at: 'الخروج المتوقع',
  container_number: 'رقم الحاوية',
  bayan_number: 'رقم البيان',
  storage_type: 'نوع التخزين',
  pricing_basis: 'أساس التسعير',
  price: 'السعر',
  free_days: 'أيام مجانية',
  grace_period_hours: 'فترة السماح (ساعات)',
  agreed_days: 'مدة الاتفاق',
  agreed_price: 'سعر المدة كلها',
  extra_day_rate: 'سعر اليوم الإضافي',
  weight_kg: 'الوزن (كجم)',
  packages_count: 'عدد الطرود',
  storage_days: 'أيام التخزين',
  storage_amount: 'رسوم التخزين',
  services_amount: 'رسوم الخدمات',
  extra_fees: 'رسوم إضافية',
  total_amount: 'الإجمالي',
  external_customer_name: 'اسم العميل غير المسجل',
  external_customer_phone: 'هاتف العميل غير المسجل',
  external_customer_id_number: 'هوية العميل غير المسجل',
  driver_name: 'اسم السائق',
  driver_phone: 'هاتف السائق',
  driver_id_number: 'رقم هوية السائق',
  vehicle_plate: 'رقم اللوحة',
  added: 'تمت الإضافة',
  removed: 'تمت الإزالة',
  retained: 'لم تتغير',
}

export const REDACTED_VALUE_LABEL = 'تم إخفاء القيمة لأسباب أمنية'

const SENSITIVE_FIELD_KEYS = new Set([
  'password',
  'password_confirmation',
  'current_password',
  'password_hash',
  'remember_token',
  'token',
  'api_token',
  'reset_token',
  'authorization',
  'secret',
  'invoice_path',
  'receipt_path',
  'file_path',
  'signed_url',
  'binary',
])

function labelFromRecord<T extends string>(
  record: Record<T, string>,
  value: string | null | undefined,
  fallback?: string
): string {
  if (!value) return fallback ?? '—'
  if (value in record) return t(record[value as T])
  return fallback ?? value
}

export function humanizeCode(value: string): string {
  const normalized = value
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
  return normalized.replace(/^\p{L}/u, (char) => char.toUpperCase())
}

export function getAuditActionLabel(action: string | null | undefined): string {
  if (!action) return '—'
  if (action in AUDIT_ACTION_LABELS) return t(AUDIT_ACTION_LABELS[action as AuditAction])
  return humanizeCode(action)
}

export function getAuditSeverityLabel(severity: string | null | undefined): string {
  return labelFromRecord(AUDIT_SEVERITY_LABELS, severity)
}

export function getAuditCategoryLabel(category: string | null | undefined): string {
  if (!category) return '—'
  if (category in AUDIT_CATEGORY_LABELS) return t(AUDIT_CATEGORY_LABELS[category as AuditCategory])
  return humanizeCode(category)
}

export function getAuditModuleLabel(module: string | null | undefined): string {
  if (!module) return '—'
  if (module in AUDIT_MODULE_LABELS) return t(AUDIT_MODULE_LABELS[module as AuditModule])
  return humanizeCode(module)
}

export function getAuditEntityLabel(type: string | null | undefined): string {
  if (!type) return t('عنصر')
  if (type in AUDIT_ENTITY_LABELS) return t(AUDIT_ENTITY_LABELS[type as AuditEntityType])
  return humanizeCode(type)
}

export function getAuditFieldLabel(key: string): string {
  if (key in AUDIT_FIELD_LABELS) return t(AUDIT_FIELD_LABELS[key])
  return humanizeCode(key)
}

export function isKnownAuditAction(action: string): action is AuditAction {
  return (AUDIT_ACTIONS as readonly string[]).includes(action)
}

export function isKnownAuditSeverity(value: string): value is AuditSeverity {
  return (AUDIT_SEVERITIES as readonly string[]).includes(value)
}

export function isKnownAuditCategory(value: string): value is AuditCategory {
  return (AUDIT_CATEGORIES as readonly string[]).includes(value)
}

export function isKnownAuditModule(value: string): value is AuditModule {
  return (AUDIT_MODULES as readonly string[]).includes(value)
}

export function isKnownAuditEntity(value: string): value is AuditEntityType {
  return (AUDIT_ENTITY_TYPES as readonly string[]).includes(value)
}

export function isPasswordAuditAction(action: string | null | undefined): boolean {
  return Boolean(action && (PASSWORD_AUDIT_ACTIONS as readonly string[]).includes(action))
}

export function isSensitiveAuditField(key: string): boolean {
  const normalized = key.toLowerCase()
  if (SENSITIVE_FIELD_KEYS.has(normalized)) return true
  return /password|token|secret|signed_url|file_path/.test(normalized)
}

export function formatAuditDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return '—'
  return formatDateTime(parsed)
}
