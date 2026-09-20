import { useTranslation } from 'react-i18next'
import i18n from '@/i18n/config'

/** Translate a catalog key. Falls back to the key (Arabic source strings). */
export function t(
  key: string | null | undefined,
  options?: Record<string, unknown>,
): string {
  if (key == null || key === '') return ''
  return String(i18n.t(key, { defaultValue: key, ...options }))
}

/** Current i18n language. Subscribe so memos that call `t()` rebuild on switch. */
export function useI18nLanguage(): string {
  const { i18n: instance } = useTranslation()
  return instance.language
}
