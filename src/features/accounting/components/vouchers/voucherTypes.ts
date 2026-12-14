import { Banknote, Briefcase, HandCoins, Landmark, PackageOpen, Receipt, Truck, UndoDot, UserRoundCheck, Wallet, type LucideIcon } from 'lucide-react'
import { t } from '@/i18n/t'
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
    label: t('سداد ناقل'),
    description: t('سداد فواتير ناقل، أو دفعة تحت الحساب'),
    journal: t('مدين: ذمم الناقلين — دائن: الخزينة / البنك'),
    icon: Truck,
  },
  supplier_payment: {
    label: t('سداد مورد عمومي'),
    description: t('سداد فواتير مورد، أو دفعة تحت الحساب'),
    journal: t('مدين: ذمم الموردين — دائن: الخزينة / البنك'),
    icon: Briefcase,
  },
  salary: {
    label: t('مرتب'),
    description: t('مرتب موظف أو سائق على راتب عن شهر'),
    journal: t('مدين: المرتبات والأجور — دائن: الخزينة / البنك'),
    icon: Banknote,
  },
  employee_advance: {
    label: t('صرف سلفة'),
    description: t('صرف طلب سلفة من الموارد البشرية بنفس مبلغه'),
    journal: t('مدين: سلف الموظفين (سائق رد السائق: مستحقات السائقين) — دائن: الخزينة / البنك'),
    icon: HandCoins,
  },
  driver_settlement: {
    label: t('تسوية رد السائق'),
    description: t('صرف صافي مستحقات السائق بعد خصم السلف'),
    journal: t('مدين: مستحقات السائقين — دائن: الخزينة / البنك'),
    icon: UserRoundCheck,
  },
  general_expense: {
    label: t('مصروف عام'),
    description: t('أي مصروف من دليل الحسابات، مربوط بشحنة أو رحلة أو عربية'),
    journal: t('مدين: حساب الصرف — دائن: الخزينة / البنك'),
    icon: Receipt,
  },
  vat_payment: {
    label: t('سداد ضريبة القيمة المضافة'),
    description: t('سداد صافي الضريبة المستحقة للهيئة بعد تسوية الفترة'),
    journal: t('مدين: ضريبة القيمة المضافة المستحقة — دائن: الخزينة / البنك'),
    icon: Landmark,
  },
  zakat_payment: {
    label: t('سداد الزكاة'),
    description: t('سداد الزكاة المستحقة للهيئة بعد تسجيلها في آخر السنة'),
    journal: t('مدين: الزكاة المستحقة — دائن: الخزينة / البنك'),
    icon: Landmark,
  },
  income_tax_payment: {
    label: t('سداد ضريبة الدخل'),
    description: t('سداد ضريبة الدخل المستحقة للهيئة بعد تسجيلها في آخر السنة'),
    journal: t('مدين: ضريبة الدخل المستحقة — دائن: الخزينة / البنك'),
    icon: Landmark,
  },
  service_expense: {
    label: t('مصروف خدمة شحنة'),
    description: t('صرف نقدي على خدمة شحنة، من غير فاتورة مورد'),
    journal: t('مدين: حساب الصرف — دائن: الخزينة / البنك'),
    icon: PackageOpen,
  },
  partner_withdrawal: {
    label: t('سحب شريك'),
    description: t('شريك بيسحب فلوس من نصيبه أو تحت الحساب'),
    journal: t('مدين: جاري الشريك — دائن: الخزينة / البنك'),
    icon: Wallet,
  },
}

/**
 * A client deposit refund is money out too, but it stays a deposit document
 * (its balance lives with the deposits): the picker opens the deposits' own
 * refund form, which saves through its own API and comes back here.
 */
export const DEPOSIT_REFUND_ENTRY = {
  label: t('رد أمانة عميل'),
  description: t('رد مبلغ للعميل من رصيد أمانته'),
  permission: 'client-deposits.store',
  path: '/accounting/client-deposits/new?type=refund&back=payment-vouchers',
  icon: UndoDot,
}

/** Salary and driver settlement share one entry in the type picker. */
export const PAYROLL_TYPES: PaymentVoucherType[] = ['salary', 'driver_settlement']

export function isPayrollType(type: PaymentVoucherType): boolean {
  return PAYROLL_TYPES.includes(type)
}

export const PAYROLL_ENTRY = {
  label: t('مرتب ورد سائق'),
  description: t('مرتب الشهر، ورد السائق معاه أو لوحده حسب إعدادات الحسابات'),
  switchLabels: { salary: t('مرتب الشهر'), driver_settlement: t('رد السائق') } as Partial<Record<PaymentVoucherType, string>>,
}
