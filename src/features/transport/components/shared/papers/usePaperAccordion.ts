import { useState } from 'react'
import type { FieldErrors } from 'react-hook-form'
import type { PapersFormFields } from '../../../schemas/paper.schema'
import type { LeadingCard } from './LeadingCards'

/**
 * Which paper card is open: one at a time, all closed at first unless the
 * page names one. A new error
 * (or the same one on a later submit, after its card was closed) opens the
 * card holding it.
 *
 * @param errorCard the key of the first card with an error, or null
 * @param initialOpen the card open when the page loads (none by default)
 */
export function usePaperAccordion(errorCard: string | null, submitCount: number, initialOpen: string | null = null) {
  const [open, setOpen] = useState<string | null>(initialOpen)
  const toggle = (key: string) => setOpen((current) => (current === key ? null : key))

  const errorKey = errorCard ? `${errorCard}:${submitCount}` : null
  const [shownErrorKey, setShownErrorKey] = useState<string | null>(null)
  if (errorKey !== shownErrorKey) {
    setShownErrorKey(errorKey)
    if (errorCard) setOpen(errorCard)
  }

  return { open, setOpen, toggle }
}

/** The error flags of a page's leading cards, keyed for firstErrorCard. */
export const leadingCardErrors = (cards: LeadingCard[]): Record<string, boolean> =>
  Object.fromEntries(cards.map((card) => [card.key, card.hasError]))

/** The card key of an extra paper. */
export const extraPaperKey = (uid: string) => `extra:${uid}`

/** The first card with an error: the fixed cards in order, then the extra papers. */
export function firstErrorCard<K extends string>(
  fixed: Record<K, boolean>,
  errors: FieldErrors<PapersFormFields>,
  papers: { uid: string }[],
): string | null {
  const fixedKey = (Object.keys(fixed) as K[]).find((key) => fixed[key])
  if (fixedKey) return fixedKey
  if (errors.port_permits) return 'port_permits'
  const index = papers.findIndex((_, i) => errors.extra_papers?.[i] !== undefined)
  return index >= 0 ? extraPaperKey(papers[index].uid) : null
}
