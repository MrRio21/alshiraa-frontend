import { getValidationErrors } from '@/lib/axios'

/** Today as YYYY-MM-DD (local). */
export function today(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Exact cents arithmetic for the totals shown while typing. */
export function toCents(value: string | number): number {
  const number = Number(value)
  return Number.isFinite(number) ? Math.round(number * 100) : 0
}

export function fromCents(cents: number): string {
  return (cents / 100).toFixed(2)
}

/** Server field errors as one map (first message per field). */
export function fieldErrors(error: unknown): Record<string, string> {
  return Object.fromEntries(Object.entries(getValidationErrors(error) ?? {}).map(([field, messages]) => [field, messages[0]]))
}
