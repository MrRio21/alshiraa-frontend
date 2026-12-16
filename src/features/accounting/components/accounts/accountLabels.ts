import { t } from '@/i18n/t'
import type { AccountKind } from '../../types/account.type'

export const ACCOUNT_KIND_LABELS: Record<AccountKind, string> = {
  get general() { return t('عام') },
  get cash_box() { return t('خزينة') },
  get bank() { return t('بنك') },
  get wallet() { return t('محفظة') },
  get partner_current() { return t('جاري شريك') },
  get expense() { return t('حساب صرف') },
}

export const ACCOUNT_KIND_STYLES: Record<AccountKind, string> = {
  general: 'bg-slate-100 text-slate-600',
  cash_box: 'bg-emerald-50 text-emerald-700',
  bank: 'bg-sky-50 text-sky-700',
  wallet: 'bg-teal-50 text-teal-700',
  partner_current: 'bg-violet-50 text-violet-700',
  expense: 'bg-amber-50 text-amber-700',
}
