import type { SettingGroup } from '../../types/settings.type'

export const SETTING_GROUP_LABELS: Record<SettingGroup, { title: string; description: string; section: string }> = {
  company: {
    title: 'بيانات الشركة',
    description: 'تظهر في ترويسة كل المستندات وفي فوتر الفاتورة',
    section: 'بيانات الشركة',
  },
  accounting: {
    title: 'إعدادات الحسابات',
    description: 'القيم المحاسبية العامة المستخدمة في النظام',
    section: 'الضريبة والمرتبات',
  },
}

export const SETTING_LABELS: Record<
  string,
  { label: string; unit?: string; max?: number; hint?: string; options?: { value: string; label: string }[] }
> = {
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
  'accounting.vat_period': {
    label: 'الفترة الضريبية',
    hint: 'بالتقويم: كل شهر، أو كل ربع سنة (يناير–مارس، أبريل–يونيو، يوليو–سبتمبر، أكتوبر–ديسمبر). لا تتغير الفترات التي تمت تسويتها',
    options: [
      { value: 'quarterly', label: 'ربع سنوي' },
      { value: 'monthly', label: 'شهري' },
    ],
  },
  'accounting.driver_allowance_payout': {
    label: 'صرف رد السائق',
    hint: 'مع المرتب: يُدرج في مسير المرتبات. منفصل: يُصرف بسند «تسوية سائق» في أي وقت',
    options: [
      { value: 'with_salary', label: 'مع المرتب' },
      { value: 'separately', label: 'منفصل (في أي وقت)' },
    ],
  },
  'accounting.advance_deduction_source': {
    label: 'خصم أقساط السلف من',
    hint: 'يُرحَّل ما لم يُخصم في الشهر إلى الشهر التالي',
    options: [
      { value: 'both', label: 'المرتب والردود (المرتب أولًا)' },
      { value: 'salary', label: 'المرتب فقط' },
      { value: 'allowance', label: 'الردود فقط' },
    ],
  },
}
