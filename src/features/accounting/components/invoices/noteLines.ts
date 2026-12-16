import { t } from '@/i18n/t'
import { toCents } from '../expenses/expenseFormUtils'

export interface NoteLineRow {
  id: number
  description: string
  quantity: string
  /** The unit price after earlier notes (what this note starts from). */
  currentUnitPrice: string
}

export interface NoteLinesDraft {
  /** Only the lines with a new price, in table order. */
  payload: { line_id: number; unit_price: string }[]
  /** line id => why its new price is refused */
  invalid: Record<number, string>
  /** line id => (old − new) × quantity, in cents (positive) */
  differences: Record<number, number>
  subtotalCents: number
}

/**
 * The lines a note re-prices from the new unit prices typed: a reduction must
 * lower a line's price (not below zero), an addition must raise it.
 */
export function draftNoteLines(rows: NoteLineRow[], prices: Record<number, string>, type: 'reduction' | 'addition'): NoteLinesDraft {
  const draft: NoteLinesDraft = { payload: [], invalid: {}, differences: {}, subtotalCents: 0 }
  for (const row of rows) {
    const typed = (prices[row.id] ?? '').trim()
    if (typed === '') continue
    const oldCents = toCents(row.currentUnitPrice)
    const newCents = toCents(typed)
    const ok = type === 'reduction' ? newCents >= 0 && newCents < oldCents : newCents > oldCents
    if (!ok) {
      draft.invalid[row.id] = type === 'reduction' ? t('يجب أن يكون أقل من السعر الحالي') : t('يجب أن يكون أكبر من السعر الحالي')
      continue
    }
    const difference = Math.round(Math.abs(oldCents - newCents) * Number(row.quantity))
    draft.payload.push({ line_id: row.id, unit_price: typed })
    draft.differences[row.id] = difference
    draft.subtotalCents += difference
  }
  return draft
}

/** Server errors keyed lines.N.unit_price / lines.N.line_id back onto the line ids sent. */
export function lineErrors(errors: Record<string, string>, sent: { line_id: number }[]): Record<number, string> {
  const byLine: Record<number, string> = {}
  for (const [key, message] of Object.entries(errors)) {
    const match = /^lines\.(\d+)\./.exec(key)
    if (match && sent[Number(match[1])]) byLine[sent[Number(match[1])].line_id] = message
  }
  return byLine
}
