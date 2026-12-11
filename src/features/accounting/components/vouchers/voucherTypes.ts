import { Banknote, Briefcase, HandCoins, Receipt, Truck, UserRoundCheck, type LucideIcon } from 'lucide-react'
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
}
