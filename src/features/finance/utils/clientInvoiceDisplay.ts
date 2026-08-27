export function formatFinancePartyName(
  party?: {
    name_ar?: string | null
    name?: string | null
    name_en?: string | null
    code?: string | null
  } | null
): string {
  return (
    party?.name_ar?.trim() ||
    party?.name?.trim() ||
    party?.name_en?.trim() ||
    party?.code?.trim() ||
    '—'
  )
}

export function formatInvoiceMoney(
  amount: string | number | null | undefined,
  currencyCode?: string | null
): string {
  if (amount === null || amount === undefined || amount === '') return '—'
  const numeric = typeof amount === 'number' ? amount : Number.parseFloat(String(amount))
  if (Number.isNaN(numeric)) return '—'
  const formatted = numeric.toLocaleString('ar-SA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return currencyCode ? `${formatted} ${currencyCode}` : formatted
}

export function formatInvoiceDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
