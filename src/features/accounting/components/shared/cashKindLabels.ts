import { t } from '@/i18n/t'

const CASH_KIND_LABELS: Record<string, string> = { cash_box: 'خزينة', bank: 'بنك', wallet: 'محفظة' }

/** Treasury / bank / wallet, in the current language (unknown kinds as they come). */
export function cashKindLabel(kind: string): string {
  return CASH_KIND_LABELS[kind] ? t(CASH_KIND_LABELS[kind]) : kind
}
