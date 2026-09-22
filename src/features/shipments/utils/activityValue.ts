import { formatCalendarDate, isCalendarDateOnly, isDateOnlyField } from '@/lib/businessTime'
import { formatShipmentDateTime } from './shipmentTableConstants'
import { STAGE_LABELS } from './shipmentLabels'
import {
  activityFieldLabel,
  chargePaymentStatusLabel,
  chargeTypeLabel,
  lookupDisplayName,
  vesselStatusLabel,
} from './followUpLabels'
import { isEirImageAttachedMarker } from './representativeQueue'
import type { ShipmentStage } from '../types/shipment.type'
import { t } from '@/i18n/t'

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isEmpty(value: unknown): boolean {
  if (value == null) return true
  if (typeof value === 'string' && value.trim() === '') return true
  return false
}

function deliveryOrderStatusLabel(value: unknown): string | null {
  const normalized = String(value).trim().toLowerCase()
  if (normalized === 'linked' || normalized === '1') return t('مربوط')
  if (normalized === 'not_linked' || normalized === '0') return t('غير مربوط')
  return null
}

/** Prefer Arabic lookup names; never dump JSON to the employee. */
export function formatActivityScalar(value: unknown, field?: string | null): string {
  if (isEmpty(value)) return '—'
  if (typeof value === 'boolean') return value ? t('نعم') : t('لا')
  if (typeof value === 'number') {
    if (field === 'delivery_order_status' || field === 'status') {
      const doLabel = deliveryOrderStatusLabel(value)
      if (doLabel) return doLabel
    }
    if (field === 'payment_status' || field?.includes('payment')) {
      return chargePaymentStatusLabel(String(value))
    }
    return String(value)
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (
      (field === 'container_return_email' || field === 'eir' || field === 'eir_email') &&
      isEirImageAttachedMarker(trimmed)
    ) {
      return t('تم إرفاق الصورة')
    }
    if (field === 'delivery_order_status' || field === 'status') {
      const doLabel = deliveryOrderStatusLabel(trimmed)
      if (doLabel) return doLabel
    }
    if (field && (field === 'payment_status' || field.endsWith('payment_status'))) {
      return chargePaymentStatusLabel(trimmed)
    }
    const doStatus = deliveryOrderStatusLabel(trimmed)
    if (doStatus && (field == null || field.includes('delivery_order') || field === 'status')) {
      return doStatus
    }
    if (field === 'current_stage' && trimmed in STAGE_LABELS) {
      return t(STAGE_LABELS[trimmed as ShipmentStage])
    }
    if (field && field.includes('charge') && FOLLOW_UP_CODE_LIKE.test(trimmed)) {
      return chargeTypeLabel(trimmed)
    }
    if (isDateOnlyField(field) || isCalendarDateOnly(trimmed)) {
      return formatCalendarDate(trimmed)
    }
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return formatShipmentDateTime(trimmed)
    const doStatusFallback = deliveryOrderStatusLabel(trimmed)
    if (doStatusFallback) return doStatusFallback
    if (FOLLOW_UP_CODE_LIKE.test(trimmed) && /_/.test(trimmed) && trimmed === trimmed.toLowerCase()) {
      return chargeTypeLabel(trimmed, trimmed.replace(/_/g, ' '))
    }
    return trimmed
  }
  if (isRecord(value)) {
    const labeled = lookupDisplayName({
      name_ar: typeof value.name_ar === 'string' ? value.name_ar : undefined,
      name: typeof value.name === 'string' ? value.name : undefined,
      name_en: typeof value.name_en === 'string' ? value.name_en : undefined,
    })
    if (labeled !== '—') {
      if (field === 'vessel_status_id') {
        return vesselStatusLabel({
          id: typeof value.id === 'number' ? value.id : 0,
          name_ar: typeof value.name_ar === 'string' ? value.name_ar : undefined,
          name: typeof value.name === 'string' ? value.name : undefined,
          name_en: typeof value.name_en === 'string' ? value.name_en : undefined,
        })
      }
      return labeled
    }
    if (typeof value.label === 'string' && value.label.trim()) return value.label.trim()
    if (typeof value.title_ar === 'string' && value.title_ar.trim()) return value.title_ar.trim()
    if (typeof value.code === 'string') return chargeTypeLabel(value.code)
    return '—'
  }
  return '—'
}

const FOLLOW_UP_CODE_LIKE = /^[a-z][a-z0-9_]+$/

export interface ActivityChangeRow {
  field: string
  label: string
  oldValue: string
  newValue: string
}

function changeSides(raw: unknown): { old: unknown; new: unknown } | null {
  if (!isRecord(raw)) return null
  if ('old' in raw || 'new' in raw) return { old: raw.old, new: raw.new }
  if ('old_value' in raw || 'new_value' in raw) return { old: raw.old_value, new: raw.new_value }
  if ('from' in raw || 'to' in raw) return { old: raw.from, new: raw.to }
  return null
}

function pushChangeRow(
  rows: ActivityChangeRow[],
  field: string,
  oldRaw: unknown,
  newRaw: unknown,
  cityNameById?: Map<number, string>
) {
  if (sameChange(oldRaw, newRaw)) return
  rows.push({
    field,
    label: activityFieldLabel(field),
    oldValue: formatChangeSide(oldRaw, field, cityNameById),
    newValue: formatChangeSide(newRaw, field, cityNameById),
  })
}

export function formatActivityChanges(
  changes: unknown,
  cityNameById?: Map<number, string>
): ActivityChangeRow[] {
  const rows: ActivityChangeRow[] = []
  if (Array.isArray(changes)) {
    for (const item of changes) {
      if (!isRecord(item)) continue
      const field =
        typeof item.field === 'string'
          ? item.field
          : typeof item.key === 'string'
            ? item.key
            : null
      if (!field) continue
      const sides = changeSides(item)
      if (!sides) continue
      pushChangeRow(rows, field, sides.old, sides.new, cityNameById)
    }
    return rows
  }
  if (!isRecord(changes)) return []
  for (const [field, raw] of Object.entries(changes)) {
    const sides = changeSides(raw)
    if (!sides) continue
    pushChangeRow(rows, field, sides.old, sides.new, cityNameById)
  }
  return rows
}

/** Diff two activity snapshots when metadata.changes is missing. */
export function activityValueDiff(
  oldValue: unknown,
  newValue: unknown,
  cityNameById?: Map<number, string>
): ActivityChangeRow[] {
  if (!isRecord(oldValue) && !isRecord(newValue)) return []
  const oldRec = isRecord(oldValue) ? oldValue : {}
  const newRec = isRecord(newValue) ? newValue : {}
  const keys = new Set([...Object.keys(oldRec), ...Object.keys(newRec)])
  const rows: ActivityChangeRow[] = []
  for (const field of keys) {
    pushChangeRow(rows, field, oldRec[field], newRec[field], cityNameById)
  }
  return rows
}

function sameChange(a: unknown, b: unknown): boolean {
  if (a == null && b == null) return true
  return String(a ?? '') === String(b ?? '')
}

function formatChangeSide(
  value: unknown,
  field: string,
  cityNameById?: Map<number, string>
): string {
  if (field === 'delivery_city_id' && (typeof value === 'string' || typeof value === 'number')) {
    const id = Number(value)
    if (Number.isFinite(id) && cityNameById?.has(id)) return cityNameById.get(id) ?? String(id)
  }
  return formatActivityScalar(value, field)
}
