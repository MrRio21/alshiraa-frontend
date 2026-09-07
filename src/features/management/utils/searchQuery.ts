/** Backend accepts any numeric term; other terms need at least 2 characters. */
export function isSearchableQuery(value: string): boolean {
  const term = value.trim()
  if (!term) return false
  if (/^\d+$/.test(term)) return true
  return term.length >= 2
}

export function normalizeSearchQuery(value: string): string {
  return value.trim()
}
