
import { t } from '@/i18n/t'

/**
 * Normalizes single-entity API responses after the axios envelope unwrap.
 * Handles cases where the entity is nested under `data`.
 */
export function extractApiEntity<T extends { id?: number }>(raw: unknown): T {
  if (raw && typeof raw === 'object' && 'id' in raw && raw.id != null) {
    return raw as T
  }

  if (
    raw &&
    typeof raw === 'object' &&
    'data' in raw &&
    raw.data &&
    typeof raw.data === 'object' &&
    'id' in raw.data &&
    (raw.data as { id?: number }).id != null
  ) {
    return raw.data as T
  }

  throw new Error(t('استجابة غير متوقعة من الخادم'))
}

export function extractApiEntityId(raw: unknown): number {
  const entity = extractApiEntity<{ id: number }>(raw)
  const id = Number(entity.id)
  if (!Number.isFinite(id) || id < 1) {
    throw new Error(t('معرّف السجل غير صالح في استجابة الخادم'))
  }
  return id
}
