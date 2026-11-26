import type { ResourceOption } from '@/lib/resourceOptions'

/**
 * Folds the Arabic spelling variants people type interchangeably
 * (أ/إ/آ → ا, ة → ه, ى → ي, ؤ → و, ئ → ي), drops diacritics/tatweel and
 * lower-cases Latin, so "مؤسسة" finds "موسسه" and "ACME" finds "acme".
 */
export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Every typed word must appear in the option's name or code. */
export function filterOptions(items: ResourceOption[], query: string): ResourceOption[] {
  const terms = normalizeSearchText(query).split(' ').filter(Boolean)
  if (terms.length === 0) return items
  return items.filter((item) => {
    const haystack = normalizeSearchText(`${item.name} ${item.code ?? ''}`)
    return terms.every((term) => haystack.includes(term))
  })
}
