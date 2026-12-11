/** Whole installments: an even split, the remainder on the last one (mirrors the server). */
export function splitInstallments(amount: number, count: number): number[] {
  if (!Number.isInteger(amount) || !Number.isInteger(count) || amount < 1 || count < 1) return []
  const base = Math.floor(amount / count)
  if (base < 1) return []
  const rows = Array.from({ length: count }, () => base)
  rows[count - 1] = amount - base * (count - 1)
  return rows
}

/** YYYY-MM plus n months. */
export function addMonths(month: string, n: number): string {
  const [year, m] = month.split('-').map(Number)
  if (!year || !m) return ''
  const date = new Date(Date.UTC(year, m - 1 + n, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

export const ADVANCE_STATUS_LABELS: Record<string, string> = {
  pending: 'مستني الصرف',
  paid: 'اتصرفت',
  cancelled: 'ملغية',
}
