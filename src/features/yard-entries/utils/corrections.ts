import { todayDateOnly } from '@/lib/businessTime'

/** The day a date is charged on: storage days are Saudi days. Null when it is not a date. */
function chargedDay(value: string | null | undefined): string | null {
  const date = new Date(value ?? '')
  return Number.isNaN(date.getTime()) ? null : todayDateOnly(date)
}

/** Whether a date typed in a form is charged on another day than `iso`. Nothing typed means no change. */
export function isAnotherDay(typed: string | null | undefined, iso: string | null | undefined): boolean {
  const [typedDay, day] = [chargedDay(typed), chargedDay(iso)]
  return typedDay !== null && day !== null && typedDay !== day
}
