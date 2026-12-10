import type { SettingGroup } from '../../types/settings.type'

export const SETTING_GROUP_LABELS: Record<SettingGroup, { title: string; description: string; section: string }> = {
  accounting: {
    title: 'إعدادات الحسابات',
    description: 'القيم المحاسبية العامة المستخدمة في النظام',
    section: 'الضريبة',
  },
}

export const SETTING_LABELS: Record<string, { label: string; unit?: string; max?: number; hint?: string }> = {
  'accounting.vat_registered': {
    label: 'الشركة مسجلة في ضريبة القيمة المضافة',
    hint: 'مسجلة: ضريبة المشتريات تُسجل في حسابها وتُخصم من ضريبة المبيعات. غير مسجلة: تُضاف على المصروف',
  },
  'accounting.purchase_tax_rate': {
    label: 'نسبة ضريبة المشتريات',
    unit: '%',
    max: 100,
    hint: 'تُحسب على مشتريات الشركة من الموردين والناقلين',
  },
  'accounting.sales_tax_rate': {
    label: 'نسبة ضريبة المبيعات',
    unit: '%',
    max: 100,
    hint: 'تُحسب على مبيعات الشركة للعملاء',
  },
}
