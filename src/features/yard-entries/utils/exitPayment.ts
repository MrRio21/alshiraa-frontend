import { getClientPaymentType } from '@/features/clients/utils/clientEnums'
import { businessDateTimeParts } from '@/lib/businessTime'
import { formatDate } from '@/lib/formatDate'
import { t } from '@/i18n/t'
import type { YardEntry } from '../types/yardEntry.type'
import type { YardExit, YardPaymentMethod, YardPaymentType } from '../types/yardExit.type'

export const PAYMENT_TYPE_LABELS: Record<YardPaymentType, string> = { cash: 'نقدي', credit: 'آجل' }

export const PAYMENT_METHOD_LABELS: Record<YardPaymentMethod, string> = {
  cash: 'نقدًا',
  card: 'شبكة',
  bank_transfer: 'تحويل بنكي',
}

/** Brought by a person who is not a registered client: always paid when leaving, never on credit. */
export function isPersonEntry(entry: Pick<YardEntry, 'client' | 'external_customer_name'>): boolean {
  return !entry.client && Boolean(entry.external_customer_name)
}

/** What the client's file says (a person pays cash); null when nobody is recorded. */
export function getEntryClientPaymentType(entry: Pick<YardEntry, 'client' | 'external_customer_name'>): YardPaymentType | null {
  if (isPersonEntry(entry)) return 'cash'
  const client = entry.client
  if (!client) return null
  return getClientPaymentType({ credit_days: client.credit_days ?? null, credit_limit: client.credit_limit ?? null })
}

/** The exit day (Saudi time) plus the client's credit days; '' when there are none. */
export function creditDueDate(exitedAt: Date, creditDays: number | null | undefined): string {
  if (!creditDays || creditDays <= 0 || Number.isNaN(exitedAt.getTime())) return ''
  const due = new Date(`${businessDateTimeParts(exitedAt).isoDate}T00:00:00Z`)
  due.setUTCDate(due.getUTCDate() + creditDays)
  return due.toISOString().slice(0, 10)
}

/** e.g. «نقدي · شبكة» or «آجل · يستحق 10/01/2027»; empty for exits saved before payment was recorded. */
export function getExitPaymentLabel(exit: Pick<YardExit, 'payment_type' | 'payment_method' | 'payment_due_date'>): string {
  if (!exit.payment_type) return ''
  const detail =
    exit.payment_type === 'credit'
      ? exit.payment_due_date && t('يستحق {{date}}', { date: formatDate(exit.payment_due_date) })
      : exit.payment_method && exit.payment_method !== 'cash' && t(PAYMENT_METHOD_LABELS[exit.payment_method])
  return [t(PAYMENT_TYPE_LABELS[exit.payment_type]), detail].filter(Boolean).join(' · ')
}
