import { describe, expect, it } from 'vitest'
import { AUDIT_ACTIONS, AUDIT_CATEGORIES, AUDIT_MODULES, AUDIT_SEVERITIES } from '../types/audit.type'
import {
  AUDIT_ACTION_LABELS,
  getAuditActionLabel,
  getAuditCategoryLabel,
  getAuditModuleLabel,
  getAuditSeverityLabel,
} from './auditLabels'

describe('audit labels', () => {
  it('maps every backend action to Arabic without exposing the raw code', () => {
    for (const action of AUDIT_ACTIONS) {
      expect(AUDIT_ACTION_LABELS[action]).toBeTruthy()
      expect(AUDIT_ACTION_LABELS[action]).not.toBe(action)
      expect(AUDIT_ACTION_LABELS[action]).not.toMatch(/_/)
    }
  })

  it('uses the specified action wording', () => {
    expect(getAuditActionLabel('USER_CREATED')).toBe('إنشاء مستخدم')
    expect(getAuditActionLabel('USER_DEPARTMENT_CHANGED')).toBe('تغيير قسم موظف')
    expect(getAuditActionLabel('USER_DEACTIVATED')).toBe('إيقاف مستخدم')
    expect(getAuditActionLabel('ADMIN_PASSWORD_CHANGED')).toBe(
      'تغيير كلمة مرور مستخدم بواسطة الإدارة'
    )
    expect(getAuditActionLabel('USER_ROLE_SYNCED')).toBe('تعديل أدوار المستخدم')
    expect(getAuditActionLabel('ROLE_PRIVILEGED_ASSIGNED')).toBe('منح دور إداري حساس')
    expect(getAuditActionLabel('USER_PERMISSIONS_SYNCED')).toBe('تعديل الصلاحيات المباشرة')
    expect(getAuditActionLabel('SHIPMENT_DELETED')).toBe('حذف شحنة')
    expect(getAuditActionLabel('SHIPMENT_TRANSACTION_NUMBER_CORRECTED')).toBe('تصحيح رقم المعاملة')
    expect(getAuditActionLabel('SHIPMENT_OPERATION_LOCK_OVERRIDDEN')).toBe(
      'تعديل بيانات الشحنة بعد الإغلاق'
    )
    expect(getAuditActionLabel('SHIPMENT_STAGE_REQUIREMENTS_OVERRIDDEN')).toBe('تجاوز متطلبات مرحلة')
    expect(getAuditActionLabel('FISCAL_YEAR_CLOSED')).toBe('إغلاق السنة المالية')
    expect(getAuditActionLabel('PAYMENT_CONFIRMED')).toBe('تأكيد سداد')
    expect(getAuditActionLabel('TRANSPORT_ORDER_CANCELLED')).toBe('إلغاء أمر نقل')
    expect(getAuditActionLabel('TRANSPORT_TRIP_CANCELLED')).toBe('إلغاء رحلة نقل')
    expect(getAuditActionLabel('YARD_ENTRY_DELETED')).toBe('حذف حركة دخول للساحة')
  })

  it('falls back to a readable label for unknown actions', () => {
    expect(getAuditActionLabel('FUTURE_UNKNOWN_ACTION')).toBe('Future unknown action')
    expect(getAuditActionLabel('FUTURE_UNKNOWN_ACTION')).not.toContain('_')
  })

  it('maps severity, category, and module to Arabic', () => {
    expect(getAuditSeverityLabel('critical')).toBe('حرج')
    expect(getAuditSeverityLabel('high')).toBe('مرتفع')
    expect(getAuditSeverityLabel('warning')).toBe('تحذير')
    expect(getAuditSeverityLabel('info')).toBe('معلومات')
    expect(AUDIT_SEVERITIES).toEqual(['critical', 'high', 'warning', 'info'])

    expect(getAuditCategoryLabel('security')).toBe('الأمان')
    expect(getAuditCategoryLabel('roles_permissions')).toBe('الأدوار والصلاحيات')
    expect(getAuditCategoryLabel('master_data')).toBe('البيانات الأساسية')
    for (const category of AUDIT_CATEGORIES) {
      expect(getAuditCategoryLabel(category)).not.toContain('_')
    }

    expect(getAuditModuleLabel('auth')).toBe('المستخدمون')
    expect(getAuditModuleLabel('permission')).toBe('الصلاحيات')
    expect(getAuditModuleLabel('logistics')).toBe('التخليص')
    expect(getAuditModuleLabel('masterdata')).toBe('البيانات الأساسية')
    for (const module of AUDIT_MODULES) {
      expect(getAuditModuleLabel(module)).not.toMatch(/[_-]/)
    }
  })
})
