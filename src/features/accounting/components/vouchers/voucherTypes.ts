import { Banknote, Briefcase, HandCoins, Landmark, PackageOpen, Receipt, Truck, UndoDot, UserRoundCheck, Wallet, type LucideIcon } from 'lucide-react'
import { t } from '@/i18n/t'
import type { InvoiceSide } from '../../constants/invoiceSides'
import type { PaymentVoucherType } from '../../types/paymentVoucher.type'

interface VoucherTypeMeta {
  label: string
  description: string
  journal: string
  icon: LucideIcon
}

/** What each payment type pays and which account it debits (the cash account is always credited). */
export const VOUCHER_TYPE_META: Record<PaymentVoucherType, VoucherTypeMeta> = {
  carrier_payment: {
    get label() { return t('سداد ناقل') },
    get description() { return t('سداد فواتير ناقل، أو دفعة تحت الحساب') },
    get journal() { return t('مدين: ذمم الناقلين — دائن: الخزينة / البنك') },
    icon: Truck,
  },
  supplier_payment: {
    get label() { return t('سداد مورد عمومي') },
    get description() { return t('سداد فواتير مورد، أو دفعة تحت الحساب') },
    get journal() { return t('مدين: ذمم الموردين — دائن: الخزينة / البنك') },
    icon: Briefcase,
  },
  salary: {
    get label() { return t('مرتب') },
    get description() { return t('مرتب موظف أو سائق على راتب عن شهر') },
    get journal() { return t('مدين: المرتبات والأجور — دائن: الخزينة / البنك') },
    icon: Banknote,
  },
  employee_advance: {
    get label() { return t('صرف سلفة') },
    get description() { return t('صرف طلب سلفة من الموارد البشرية بنفس مبلغه') },
    get journal() { return t('مدين: سلف الموظفين (سائق رد السائق: مستحقات السائقين) — دائن: الخزينة / البنك') },
    icon: HandCoins,
  },
  driver_settlement: {
    get label() { return t('تسوية رد السائق') },
    get description() { return t('صرف صافي مستحقات السائق بعد خصم السلف') },
    get journal() { return t('مدين: مستحقات السائقين — دائن: الخزينة / البنك') },
    icon: UserRoundCheck,
  },
  general_expense: {
    get label() { return t('مصروف عام') },
    get description() { return t('أي مصروف من دليل الحسابات، مرتبط بشحنة أو رحلة أو مركبة') },
    get journal() { return t('مدين: حساب الصرف — دائن: الخزينة / البنك') },
    icon: Receipt,
  },
  vat_payment: {
    get label() { return t('سداد ضريبة القيمة المضافة') },
    get description() { return t('سداد صافي الضريبة المستحقة للهيئة بعد تسوية الفترة') },
    get journal() { return t('مدين: ضريبة القيمة المضافة المستحقة — دائن: الخزينة / البنك') },
    icon: Landmark,
  },
  zakat_payment: {
    get label() { return t('سداد الزكاة') },
    get description() { return t('سداد الزكاة المستحقة للهيئة بعد تسجيلها في نهاية السنة') },
    get journal() { return t('مدين: الزكاة المستحقة — دائن: الخزينة / البنك') },
    icon: Landmark,
  },
  income_tax_payment: {
    get label() { return t('سداد ضريبة الدخل') },
    get description() { return t('سداد ضريبة الدخل المستحقة للهيئة بعد تسجيلها في نهاية السنة') },
    get journal() { return t('مدين: ضريبة الدخل المستحقة — دائن: الخزينة / البنك') },
    icon: Landmark,
  },
  service_expense: {
    get label() { return t('مصروف خدمة شحنة') },
    get description() { return t('صرف نقدي على خدمة شحنة، بدون فاتورة مورد') },
    get journal() { return t('مدين: حساب الصرف — دائن: الخزينة / البنك') },
    icon: PackageOpen,
  },
  partner_withdrawal: {
    get label() { return t('سحب شريك') },
    get description() { return t('سحب الشريك مبلغاً من نصيبه أو تحت الحساب') },
    get journal() { return t('مدين: جاري الشريك — دائن: الخزينة / البنك') },
    icon: Wallet,
  },
  deposit_refund: {
    get label() { return t('رد أمانة عميل') },
    get description() { return t('رد مبلغ للعميل من رصيد أمانته') },
    get journal() { return t('مدين: أمانات العملاء — دائن: الخزينة / البنك') },
    icon: UndoDot,
  },
}

/** What a type pays: the yards post to their own supplier and deposit accounts. */
export function voucherJournal(type: PaymentVoucherType, side: InvoiceSide = 'transport'): string {
  if (side === 'yards' && type === 'supplier_payment') return t('مدين: موردو الساحات — دائن: الخزينة / البنك')
  if (side === 'yards' && type === 'deposit_refund') return t('مدين: أمانات عملاء الساحات — دائن: الخزينة / البنك')
  if (side === 'yards' && type === 'salary') return t('مدين: رواتب موظفي الساحات — دائن: الخزينة / البنك')
  if (side === 'yards' && type === 'employee_advance') return t('مدين: سلف الموظفين — دائن: الخزينة / البنك')
  return VOUCHER_TYPE_META[type].journal
}

/** Icon tile colours by family: parties, payroll, taxes, expenses, partners. */
export const VOUCHER_TYPE_TONE: Record<PaymentVoucherType, string> = {
  carrier_payment: 'bg-sky-50 text-sky-600',
  supplier_payment: 'bg-sky-50 text-sky-600',
  salary: 'bg-violet-50 text-violet-600',
  employee_advance: 'bg-violet-50 text-violet-600',
  driver_settlement: 'bg-violet-50 text-violet-600',
  vat_payment: 'bg-amber-50 text-amber-600',
  zakat_payment: 'bg-amber-50 text-amber-600',
  income_tax_payment: 'bg-amber-50 text-amber-600',
  general_expense: 'bg-rose-50 text-rose-600',
  service_expense: 'bg-rose-50 text-rose-600',
  partner_withdrawal: 'bg-emerald-50 text-emerald-600',
  deposit_refund: 'bg-emerald-50 text-emerald-600',
}

/** Salary and driver settlement share one entry in the type picker. */
export const PAYROLL_TYPES: PaymentVoucherType[] = ['salary', 'driver_settlement']

export function isPayrollType(type: PaymentVoucherType): boolean {
  return PAYROLL_TYPES.includes(type)
}

export const PAYROLL_ENTRY = {
  get label() { return t('مرتب ورد سائق') },
  get description() { return t('مرتب الشهر، ورد السائق معه أو منفصلاً حسب إعدادات الحسابات') },
  get switchLabels() { return { salary: t('مرتب الشهر'), driver_settlement: t('رد السائق') } as Partial<Record<PaymentVoucherType, string>> },
}
