import {
  ACCESS_KNOWN_ROLES,
  ACCESS_MANAGEMENT_ROLES,
  ACCESS_OPERATIONAL_ROLES,
  ACCESS_SYSTEM_ACCOUNT_ROLES,
  ACCESS_WARNING_CODES,
  ACCESS_WARNING_SEVERITIES,
  type AccessKnownRole,
  type AccessPermissionSource,
  type AccessReviewTone,
  type AccessWarning,
  type AccessWarningCode,
  type AccessWarningSeverity,
} from '../types/accessControl.type'
import { t } from '@/i18n/t'
import { getLocale } from '@/i18n/locale'

export const ROLE_LABELS: Record<AccessKnownRole, string> = {
  developer: 'مطور النظام',
  'super-admin': 'مدير النظام الأعلى',
  admin: 'مدير النظام',
  manager: 'مدير',
  viewer: 'مشاهد',
  client: 'عميل',
  accounts: 'حسابات',
  transport: 'نقل',
  'yard-operator': 'موظف ساحة',
  'yard-accountant': 'محاسب ساحات',
}

export const USER_TYPE_LABELS: Record<string, string> = {
  employee: 'موظف',
  client: 'عميل',
}

export const ACCESS_WARNING_LABELS: Record<AccessWarningCode, string> = {
  INACTIVE_USER_WITH_ASSIGNMENTS: 'موظف غير نشط وما زالت لديه معاملات مسندة',
  CLIENT_ROLE_TYPE_MISMATCH: 'نوع الحساب لا يتوافق مع الدور المسند',
  USER_WITHOUT_ROLE: 'المستخدم بدون دور',
  EMPLOYEE_WITHOUT_DEPARTMENT: 'الموظف غير مرتبط بقسم',
  ROLE_DEPARTMENT_MISMATCH: 'الدور لا يتوافق مع قسم الموظف',
  MULTIPLE_PRIVILEGED_ROLES: 'المستخدم يحمل أكثر من دور إداري حساس',
  DIRECT_PERMISSIONS_PRESENT: 'لديه صلاحيات مباشرة خارج الأدوار',
}

export const ACCESS_WARNING_SEVERITY_LABELS: Record<AccessWarningSeverity, string> = {
  high: 'مرتفع',
  medium: 'متوسط',
  low: 'منخفض',
  info: 'معلومة',
}

export const REVIEW_TONE_LABELS: Record<AccessReviewTone, string> = {
  problem: 'مشكلة',
  review: 'مراجعة',
  info: 'معلومة',
  none: '—',
}

export const PERMISSION_RESOURCE_LABELS: Record<string, string> = {
  shipments: 'الشحنات',
  containers: 'الحاويات',
  'shipment-stages': 'مراحل الشحنة',
  'shipment-activity': 'سجل نشاط الشحنة',
  'shipment-clearances': 'تخليص الشحنة',
  'daily-updates': 'التحديثات اليومية',
  users: 'المستخدمون',
  'user-roles': 'أدوار وصلاحيات المستخدم',
  roles: 'الأدوار',
  permissions: 'الصلاحيات',
  clients: 'العملاء',
  'sub-clients': 'المستوردون',
  contracts: 'العقود',
  'contract-transport-rates': 'أسعار النقل في العقود',
  'contract-service-rates': 'أسعار الخدمات في العقود',
  'contract-documents': 'مستندات العقود',
  'carrier-contracts': 'عقود الناقلين',
  'carrier-contract-transport-rates': 'أسعار النقل في عقود الناقلين',
  'carrier-contract-service-rates': 'أسعار الخدمات في عقود الناقلين',
  'carrier-contract-documents': 'مستندات عقود الناقلين',
  'transport-orders': 'أوامر النقل',
  'transport-order-containers': 'حاويات أمر النقل',
  'transport-trips': 'رحلات النقل',
  'transport-carriers': 'موردين النقل',
  'transport-drivers': 'السائقون',
  'driver-allowance-rates': 'رد السائق',
  'transport-vehicles': 'المركبات',
  yards: 'الساحات',
  'yard-entries': 'إدخالات الساحة',
  'yard-exits': 'إخراجات الساحة',
  'yard-service-rates': 'أسعار خدمات الساحة',
  'yard-services': 'كتالوج خدمات الساحة',
  'yard-container-types': 'أنواع الحاويات',
  'services': 'الخدمات',
  'management-dashboard': 'مركز التحكم',
  settings: 'الإعدادات',
  'shipment-services': 'خدمات الشحنات (الحسابات)',
  accounts: 'دليل الحسابات',
  'service-expenses': 'مصروفات الخدمات',
  'client-deposits': 'أمانات العملاء',
  'client-invoices': 'فواتير العملاء',
  'yard-invoices': 'فواتير الساحات',
  'yard-receipts': 'سندات قبض الساحات',
  'yard-deposits': 'أمانات عملاء الساحات',
  'yard-vouchers': 'مصروفات وسندات صرف الساحات',
  'yard-purchases': 'فواتير موردي الساحات',
  'yard-transfers': 'تحويلات الساحات',
  'side-transfers': 'التحويل بين النقل والساحات',
  'yard-accounts': 'دليل حسابات الساحات',
  'yard-reports': 'تقارير الساحات',
  'yard-clients': 'عملاء الساحات',
  'yard-suppliers': 'موردو الساحات',
  'client-receipts': 'سندات القبض',
  'financial-reports': 'التقارير المالية',
  'purchase-invoices': 'فواتير المشتريات',
  'payment-vouchers': 'سندات الصرف',
  'employee-advances': 'طلبات السلف (الموارد البشرية)',
  'salary-adjustments': 'إضافات وخصومات المرتب (الموارد البشرية)',
  prices: 'الأسعار والتكاليف',
  'management-exceptions': 'التنبيهات التشغيلية',
  'management-workloads': 'أحمال العمل',
  'management-audit': 'سجل النشاط',
  'management-access-control': 'التحكم في الوصول',
  'management-access-control-user': 'تفاصيل صلاحيات المستخدم',
  departments: 'الأقسام',
  agents: 'الوكلاء',
  brokers: 'الوسطاء',
  ports: 'الموانئ',
  cities: 'المدن',
  terminals: 'المحطات',
}

export const PERMISSION_ACTION_LABELS: Record<string, string> = {
  index: 'عرض القائمة',
  show: 'عرض التفاصيل',
  store: 'إضافة',
  update: 'تعديل',
  price: 'تعديل سعر النقل',
  destroy: 'حذف',
  close: 'إغلاق الشحنة',
  expense: 'تسجيل مصروف',
  view: 'عرض',
  use: 'استخدام',
  'change-status': 'تغيير الحالة',
  release: 'تأكيد خروج الحاوية',
  'release-unpaid': 'إخراج حاوية عميل نقدي قبل السداد',
  'over-credit': 'إخراج حاوية لعميل تجاوز حد الائتمان',
  'cancel-released': 'الإلغاء بعد خروج الحاوية',
  bank: 'بيانات الحساب البنكي والآيبان',
  'set-credit': 'تحديد أيام الائتمان وحده للعميل',
  'special-price': 'تخزين مجاني أو بسعر أقل من المعتمد',
  correct: 'تصحيح يوم الدخول أو الخروج أو العميل بعد الخروج',
  'sync-roles': 'تعيين الأدوار',
  'sync-permissions': 'تعيين الصلاحيات',
  'assign-management': 'منح أو سحب دور مدير أو أعلى',
  'assign-privileged': 'منح أو سحب دور Super Admin / المطوّر',
  'manage-developers': 'إدارة حسابات المطوّرين',
  'create-account': 'إنشاء حساب دخول للموظف',
  collect: 'تحصيل',
  pay: 'سداد',
  cancel: 'إلغاء',
  'cancel-invoiced': 'إلغاء بعد فاتورة العميل',
  'view-deleted': 'عرض الملغى',
  'edit-trip-price': 'تعديل سعر الرحلة عن العقد',
  'invoice-open-trips': 'فوترة رحلات لم تكتمل',
  'carrier-payment': 'سداد ناقل',
  'supplier-payment': 'سداد مورد عمومي',
  salary: 'مرتب',
  'employee-advance': 'صرف سلفة',
  'driver-settlement': 'تسوية رد السائق',
  notes: 'إشعارات تخفيض / إضافة',
  'client-statement': 'كشف حساب عميل',
  'supplier-statement': 'كشف حساب مورد',
  'carrier-statement': 'كشف حساب ناقل',
  'driver-statement': 'كشف حساب سائق',
  'client-aging': 'أعمار ديون العملاء',
  'supplier-aging': 'أعمار ديون الموردين',
  'carrier-aging': 'أعمار ديون الناقلين',
  'vehicle-report': 'تقرير سيارة',
  'general-expense': 'مصروف عام',
  'containers-inside': 'الحاويات الموجودة في الساحة',
  'client-containers': 'حاويات العملاء',
  'gate-movement': 'حركة الدخول والخروج',
  'overstayed-containers': 'الحاويات المتأخرة وطويلة البقاء',
  'unbilled-containers': 'المستحق غير المفوتر',
}

export const ASSIGNEE_CAPABILITY_LABELS: Record<string, string> = {
}

function labelFromRecord(record: Record<string, string>, value: string | null | undefined, fallback?: string) {
  if (!value) return fallback ?? '—'
  const mapped = record[value]
  return mapped ? t(mapped) : fallback ?? value
}

export function getRoleLabel(name: string | null | undefined): string {
  return labelFromRecord(ROLE_LABELS, name)
}

export function getUserTypeLabel(type: string | null | undefined): string {
  return labelFromRecord(USER_TYPE_LABELS, type)
}

export function getUserStatusLabel(status: number | string | null | undefined): string {
  if (status === 1 || status === '1' || status === 'active') return t('نشط')
  if (status === 0 || status === '0' || status === 'inactive') return t('غير نشط')
  return '—'
}

export function getAccessWarningLabel(code: string | null | undefined): string {
  return labelFromRecord(ACCESS_WARNING_LABELS, code, t('ملاحظة على إعدادات الوصول'))
}

export function getAccessWarningSeverityLabel(severity: string | null | undefined): string {
  return labelFromRecord(ACCESS_WARNING_SEVERITY_LABELS, severity)
}

/** The backend label in the current language, if it sent one. */
function backendLabel(labelAr?: string | null, labelEn?: string | null): string | null {
  return (getLocale() === 'en' ? labelEn : labelAr) || null
}

export function getPermissionResourceLabel(resource: string | null | undefined, fallbackAr?: string | null, fallbackEn?: string | null): string {
  const label = backendLabel(fallbackAr, fallbackEn)
  if (label) return label
  if (!resource) return t('أخرى')
  return t(PERMISSION_RESOURCE_LABELS[resource]) ?? resource.replace(/-/g, ' ')
}

export function getPermissionSlugParts(slug: string): { resource: string; action: string } {
  const dot = slug.indexOf('.')
  if (dot === -1) return { resource: slug, action: '' }
  return { resource: slug.slice(0, dot), action: slug.slice(dot + 1) }
}

export function getPermissionLabel(slug: string, labelAr?: string | null, labelEn?: string | null): string {
  const label = backendLabel(labelAr, labelEn)
  if (label) return label
  const { resource, action } = getPermissionSlugParts(slug)
  const resourceLabel = getPermissionResourceLabel(resource)
  const actionLabel = action ? (t(PERMISSION_ACTION_LABELS[action]) ?? action) : ''
  return actionLabel ? `${resourceLabel} — ${actionLabel}` : resourceLabel
}

export function getBypassSourceLabel(source: string | null | undefined): string {
  if (!source) return '—'
  return getRoleLabel(source)
}

export function isManagementRole(name: string): boolean {
  return (ACCESS_MANAGEMENT_ROLES as readonly string[]).includes(name)
}

export function isOperationalRole(name: string): boolean {
  return (ACCESS_OPERATIONAL_ROLES as readonly string[]).includes(name)
}

export function isSystemAccountRole(name: string): boolean {
  return (ACCESS_SYSTEM_ACCOUNT_ROLES as readonly string[]).includes(name)
}

export function isKnownAccessWarning(code: string): code is AccessWarningCode {
  return (ACCESS_WARNING_CODES as readonly string[]).includes(code)
}

export function isKnownWarningSeverity(value: string): value is AccessWarningSeverity {
  return (ACCESS_WARNING_SEVERITIES as readonly string[]).includes(value)
}

export function isKnownRoleName(name: string): name is AccessKnownRole {
  return (ACCESS_KNOWN_ROLES as readonly string[]).includes(name)
}

export function formatPermissionSources(sources: AccessPermissionSource[]): string {
  if (!sources.length) return '—'
  const parts = sources.map((source) => {
    if (source.type === 'direct') return t('صلاحية مباشرة')
    if (source.type === 'role') return getRoleLabel(source.name)
    return source.name || source.type
  })
  return [...new Set(parts)].join(' + ')
}

export function getAssigneeCapabilityLabel(code: string): string {
  return t(ASSIGNEE_CAPABILITY_LABELS[code]) ?? code
}

export function getDepartmentDisplay(
  department: { name_ar?: string | null; name_en?: string | null; code?: string | null } | null | undefined,
  options?: { isSystemAccount?: boolean; hasMissingDepartmentWarning?: boolean }
): string {
  if (department?.name_ar) return department.name_ar
  if (department?.name_en) return department.name_en
  if (department?.code) return department.code
  if (options?.isSystemAccount && !options.hasMissingDepartmentWarning) return t('حساب نظام')
  return '—'
}

export function warningSeverityRank(severity: string): number {
  if (severity === 'high') return 0
  if (severity === 'medium') return 1
  if (severity === 'low') return 2
  if (severity === 'info') return 3
  return 4
}

export function sortAccessWarnings(warnings: AccessWarning[]): AccessWarning[] {
  return [...warnings].sort(
    (left, right) => warningSeverityRank(left.severity) - warningSeverityRank(right.severity)
  )
}

export function getReviewTone(warnings: AccessWarning[]): AccessReviewTone {
  if (warnings.some((warning) => warning.severity === 'high')) return 'problem'
  if (warnings.some((warning) => warning.severity === 'medium')) return 'review'
  if (warnings.some((warning) => warning.severity === 'low' || warning.severity === 'info')) {
    return 'info'
  }
  return 'none'
}

export function isInterventionSeverity(severity: string): boolean {
  return severity === 'high' || severity === 'medium'
}

export function isInformationalSeverity(severity: string): boolean {
  return severity === 'low' || severity === 'info'
}
