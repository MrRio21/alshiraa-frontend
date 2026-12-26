/** How the storage of an entry is priced. */
export type PricingMode = 'agreement' | 'tariff'

/** The agreed price of the period, as typed. All three go together. */
export interface StorageTerms {
  days: string
  price: string
  extraRate: string
}

export const EMPTY_TERMS: StorageTerms = { days: '', price: '', extraRate: '' }

/** One row's terms: what it does not set comes from the shared ones. */
export function mergeTerms(shared: StorageTerms, own: StorageTerms): StorageTerms {
  return {
    days: own.days || shared.days,
    price: own.price || shared.price,
    extraRate: own.extraRate || shared.extraRate,
  }
}

export function termsComplete(terms: StorageTerms): boolean {
  return Number(terms.days) >= 1 && terms.price !== '' && terms.extraRate !== ''
}

export function termsPayload(terms: StorageTerms) {
  return {
    agreed_days: Number(terms.days),
    agreed_price: Number(terms.price),
    extra_day_rate: Number(terms.extraRate),
  }
}

/** The last agreed day; the entry day is the first one, as the server counts. */
export function lastAgreedDay(enteredAt: string | undefined, days: string): Date | null {
  const count = Number(days)
  const start = enteredAt ? new Date(enteredAt) : new Date()
  if (!(count >= 1) || Number.isNaN(start.getTime())) return null
  start.setDate(start.getDate() + count - 1)
  return Number.isNaN(start.getTime()) ? null : start
}
