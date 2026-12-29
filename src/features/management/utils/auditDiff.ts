import type { AuditLog, AuditValueMap } from '../types/audit.type'
import {
  getAuditFieldLabel,
  isPasswordAuditAction,
  isSensitiveAuditField,
  REDACTED_VALUE_LABEL,
} from './auditLabels'
import { getPricingBasisLabel, getStorageTypeLabel } from '@/features/yard-entries/types/yardEntry.type'
import { formatYardDateTime } from '@/features/yard-entries/utils/yardStay'
import { t } from '@/i18n/t'

export const EMPTY_VALUE_LABEL = 'فارغ'
export const RETAINED_COLLAPSE_THRESHOLD = 8

export type AuditDiffKind = 'scalar' | 'list' | 'object' | 'redacted'

export interface AuditListDiff {
  added: unknown[]
  removed: unknown[]
  retained: unknown[]
}

export interface AuditDiffEntry {
  key: string
  label: string
  kind: AuditDiffKind
  oldValue?: unknown
  newValue?: unknown
  list?: AuditListDiff
  children?: AuditDiffEntry[]
}

const HIDDEN_METADATA_KEYS = new Set([
  'added',
  'removed',
  'retained',
  'auditable_type',
  'auditable_id',
])

/** Yard times are kept as the database has them: UTC, without saying so. */
const YARD_TIME_KEYS = new Set(['entered_at', 'exited_at', 'released_at', 'expected_exit_at'])
const UTC_WITHOUT_ZONE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/

export function isEmptyAuditMap(value: unknown): boolean {
  if (value == null) return true
  if (typeof value !== 'object') return false
  if (Array.isArray(value)) return value.length === 0
  return Object.keys(value as AuditValueMap).length === 0
}

export function isListSyncMetadata(metadata: AuditValueMap | null | undefined): boolean {
  if (!metadata) return false
  return (
    Array.isArray(metadata.added) ||
    Array.isArray(metadata.removed) ||
    Array.isArray(metadata.retained)
  )
}

function asList(value: unknown): unknown[] {
  if (Array.isArray(value)) return value
  return []
}

export function listDiffFromValues(before: unknown, after: unknown): AuditListDiff {
  const oldItems = asList(before).map(normalizeComparable)
  const newItems = asList(after).map(normalizeComparable)
  return {
    added: newItems.filter((item) => !oldItems.includes(item)),
    removed: oldItems.filter((item) => !newItems.includes(item)),
    retained: oldItems.filter((item) => newItems.includes(item)),
  }
}

function normalizeComparable(value: unknown): string {
  if (value == null) return ''
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

export function formatAuditScalar(value: unknown, key?: string): string {
  if (key && isSensitiveAuditField(key)) return REDACTED_VALUE_LABEL
  if (value === undefined || value === null || value === '') return EMPTY_VALUE_LABEL
  if (typeof value === 'boolean') return value ? t('نعم') : t('لا')
  if (key === 'status' && (value === 1 || value === 0 || value === '1' || value === '0')) {
    return Number(value) === 1 ? t('نشط') : t('غير نشط')
  }
  if (key === 'storage_type') return getStorageTypeLabel(Number(value))
  if (key === 'pricing_basis') return getPricingBasisLabel(Number(value))
  if (key && YARD_TIME_KEYS.has(key) && typeof value === 'string') {
    return formatYardDateTime(UTC_WITHOUT_ZONE.test(value) ? `${value.replace(' ', 'T')}Z` : value)
  }
  if (typeof value === 'number') return String(value)
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    if (value.length === 0) return EMPTY_VALUE_LABEL
    return value.map((item) => formatAuditScalar(item)).join('، ')
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as AuditValueMap)
    if (entries.length === 0) return EMPTY_VALUE_LABEL
    return entries
      .map(([childKey, childValue]) => `${getAuditFieldLabel(childKey)}: ${formatAuditScalar(childValue, childKey)}`)
      .join(' · ')
  }
  return String(value)
}

function valuesEqual(left: unknown, right: unknown): boolean {
  return normalizeComparable(left) === normalizeComparable(right)
}

function isPlainObject(value: unknown): value is AuditValueMap {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function buildObjectEntries(oldValue: AuditValueMap, newValue: AuditValueMap): AuditDiffEntry[] {
  const keys = Array.from(new Set([...Object.keys(oldValue), ...Object.keys(newValue)]))
  return keys
    .map((key) => buildEntry(key, oldValue[key], newValue[key]))
    .filter((entry): entry is AuditDiffEntry => entry != null)
}

function buildEntry(key: string, oldValue: unknown, newValue: unknown): AuditDiffEntry | null {
  if (isSensitiveAuditField(key)) {
    return {
      key,
      label: getAuditFieldLabel(key),
      kind: 'redacted',
    }
  }

  if (Array.isArray(oldValue) || Array.isArray(newValue)) {
    const list = listDiffFromValues(oldValue, newValue)
    if (list.added.length === 0 && list.removed.length === 0 && valuesEqual(oldValue, newValue)) {
      return null
    }
    return {
      key,
      label: getAuditFieldLabel(key),
      kind: 'list',
      list,
    }
  }

  if (isPlainObject(oldValue) || isPlainObject(newValue)) {
    const children = buildObjectEntries(
      isPlainObject(oldValue) ? oldValue : {},
      isPlainObject(newValue) ? newValue : {}
    )
    if (children.length === 0) return null
    return {
      key,
      label: getAuditFieldLabel(key),
      kind: 'object',
      children,
    }
  }

  if (valuesEqual(oldValue, newValue)) return null

  return {
    key,
    label: getAuditFieldLabel(key),
    kind: 'scalar',
    oldValue,
    newValue,
  }
}

export function buildAuditDiff(item: Pick<AuditLog, 'action' | 'old_values' | 'new_values' | 'metadata'>): {
  entries: AuditDiffEntry[]
  redacted: boolean
} {
  const oldValues = item.old_values ?? {}
  const newValues = item.new_values ?? {}
  const metadata = item.metadata ?? {}

  if (isPasswordAuditAction(item.action) && isEmptyAuditMap(oldValues) && isEmptyAuditMap(newValues)) {
    return { entries: [{ key: 'secret', label: t('القيمة'), kind: 'redacted' }], redacted: true }
  }

  const entries: AuditDiffEntry[] = []

  if (isListSyncMetadata(metadata)) {
    entries.push({
      key: 'sync',
      label: getAuditFieldLabel(
        Array.isArray(metadata.added) && metadata.added.some((value) => String(value).includes('.'))
          ? 'permissions'
          : 'roles'
      ),
      kind: 'list',
      list: {
        added: asList(metadata.added),
        removed: asList(metadata.removed),
        retained: asList(metadata.retained),
      },
    })
  }

  const valueKeys = Array.from(new Set([...Object.keys(oldValues), ...Object.keys(newValues)]))
  for (const key of valueKeys) {
    if (isListSyncMetadata(metadata) && (key === 'roles' || key === 'permissions')) continue
    const entry = buildEntry(key, oldValues[key], newValues[key])
    if (entry) entries.push(entry)
  }

  return { entries, redacted: entries.some((entry) => entry.kind === 'redacted') }
}

export function summarizeAuditChange(item: Pick<AuditLog, 'action' | 'old_values' | 'new_values' | 'metadata'>): string {
  const { entries, redacted } = buildAuditDiff(item)
  if (redacted && entries.length === 1 && entries[0]?.kind === 'redacted') {
    return REDACTED_VALUE_LABEL
  }
  if (entries.length === 0) return '—'

  const first = entries[0]
  if (first.kind === 'list' && first.list) {
    const parts: string[] = []
    if (first.list.added.length > 0) parts.push(`إضافة ${first.list.added.length}`)
    if (first.list.removed.length > 0) parts.push(`إزالة ${first.list.removed.length}`)
    if (parts.length === 0) return t('بدون تغيير في القائمة')
    return parts.join(' · ')
  }

  if (first.kind === 'scalar') {
    const summary = `${first.label}: ${formatAuditScalar(first.oldValue, first.key)} → ${formatAuditScalar(first.newValue, first.key)}`
    return entries.length > 1 ? `${summary} +${entries.length - 1}` : summary
  }

  return entries.length === 1 ? first.label : `${entries.length} تغييرات`
}

export function relevantAuditMetadata(metadata: AuditValueMap | null | undefined): Array<{
  key: string
  label: string
  value: string
}> {
  if (!metadata || isEmptyAuditMap(metadata)) return []
  return Object.entries(metadata)
    .filter(([key]) => !HIDDEN_METADATA_KEYS.has(key) && !isSensitiveAuditField(key))
    .map(([key, value]) => ({
      key,
      label: getAuditFieldLabel(key),
      value: formatAuditScalar(value, key),
    }))
    .filter((item) => item.value !== EMPTY_VALUE_LABEL)
}
