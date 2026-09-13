import i18n from '@/i18n/config'

/** Translate a catalog key. Falls back to the key (Arabic source strings). */
export function t(
  key: string | null | undefined,
  options?: Record<string, unknown>,
): string {
  if (key == null || key === '') return ''
  return String(i18n.t(key, { defaultValue: key, ...options }))
}
