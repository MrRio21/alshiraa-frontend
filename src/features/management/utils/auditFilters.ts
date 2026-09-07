import type { AuditListParams } from '../types/audit.type'
import { AUDIT_ENTITY_TYPES, SENSITIVE_AUDIT_SEVERITIES } from '../types/audit.type'
import { isKnownAuditAction, isKnownAuditCategory, isKnownAuditModule, isKnownAuditSeverity } from './auditLabels'

export const AUDIT_DATE_PRESETS = [
  { id: '', label: 'كل الفترات' },
  { id: 'today', label: 'اليوم' },
  { id: 'last_7_days', label: 'آخر 7 أيام' },
  { id: 'last_30_days', label: 'آخر 30 يومًا' },
  { id: 'custom', label: 'مخصص' },
] as const

export type AuditDatePresetId = (typeof AUDIT_DATE_PRESETS)[number]['id']

export interface AuditFilterState {
  search: string
  severity: string
  category: string
  date_preset: AuditDatePresetId | string
  date_from: string
  date_to: string
  actor_id: string
  action: string
  module: string
  entity_type: string
  shipment_id: string
  user_id: string
  page: number
}

export const EMPTY_AUDIT_FILTERS: AuditFilterState = {
  search: '',
  severity: '',
  category: '',
  date_preset: '',
  date_from: '',
  date_to: '',
  actor_id: '',
  action: '',
  module: '',
  entity_type: '',
  shipment_id: '',
  user_id: '',
  page: 1,
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addLocalDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  next.setDate(next.getDate() + days)
  return next
}

export function auditDateRangeForPreset(
  preset: string,
  now = new Date()
): { date_from: string; date_to: string } {
  const today = formatLocalDate(now)
  if (preset === 'today') return { date_from: today, date_to: today }
  if (preset === 'last_7_days') {
    return { date_from: formatLocalDate(addLocalDays(now, -6)), date_to: today }
  }
  if (preset === 'last_30_days') {
    return { date_from: formatLocalDate(addLocalDays(now, -29)), date_to: today }
  }
  return { date_from: '', date_to: '' }
}

function optionalPositiveInt(value: string | null): string {
  if (!value) return ''
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? String(parsed) : ''
}

function optionalDate(value: string | null): string {
  if (!value) return ''
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : ''
}

function inferDatePreset(dateFrom: string, dateTo: string, now = new Date()): AuditDatePresetId | string {
  if (!dateFrom && !dateTo) return ''
  for (const preset of AUDIT_DATE_PRESETS) {
    if (!preset.id || preset.id === 'custom') continue
    const range = auditDateRangeForPreset(preset.id, now)
    if (range.date_from === dateFrom && range.date_to === dateTo) return preset.id
  }
  return 'custom'
}

export function auditFiltersFromSearchParams(
  params: URLSearchParams,
  now = new Date()
): AuditFilterState {
  const action = params.get('action') ?? ''
  const knownAction = isKnownAuditAction(action) || action === ''
  const severity = params.get('severity') ?? ''
  const category = params.get('category') ?? ''
  const module = params.get('module') ?? ''
  const entityType = params.get('auditable_type') ?? params.get('entity_type') ?? ''
  const dateFrom = optionalDate(params.get('date_from'))
  const dateTo = optionalDate(params.get('date_to'))
  const requestedPreset = params.get('date_preset') ?? ''

  return {
    search: params.get('search') ?? '',
    severity: isKnownAuditSeverity(severity) || severity === '' ? severity : '',
    category: isKnownAuditCategory(category) || category === '' ? category : '',
    date_preset:
      requestedPreset === 'custom'
        ? 'custom'
        : inferDatePreset(dateFrom, dateTo, now) || (requestedPreset === '' ? '' : 'custom'),
    date_from: dateFrom,
    date_to: dateTo,
    actor_id: optionalPositiveInt(params.get('actor_id')),
    action: knownAction ? action : '',
    module: isKnownAuditModule(module) || module === '' ? module : '',
    entity_type: (AUDIT_ENTITY_TYPES as readonly string[]).includes(entityType) ? entityType : '',
    shipment_id: optionalPositiveInt(params.get('shipment_id')),
    user_id: optionalPositiveInt(params.get('user_id')),
    page: Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1),
  }
}

export function auditFiltersToSearchParams(filters: AuditFilterState): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.search.trim()) params.set('search', filters.search.trim())
  if (filters.severity) params.set('severity', filters.severity)
  if (filters.category) params.set('category', filters.category)
  if (filters.date_from) params.set('date_from', filters.date_from)
  if (filters.date_to) params.set('date_to', filters.date_to)
  if (filters.date_preset === 'custom') params.set('date_preset', 'custom')
  if (filters.actor_id) params.set('actor_id', filters.actor_id)
  if (filters.action) params.set('action', filters.action)
  if (filters.module) params.set('module', filters.module)
  if (filters.entity_type) params.set('auditable_type', filters.entity_type)
  if (filters.shipment_id) params.set('shipment_id', filters.shipment_id)
  if (filters.user_id) params.set('user_id', filters.user_id)
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

export function auditFiltersToApiParams(filters: AuditFilterState, perPage = 25): AuditListParams {
  const params: AuditListParams = {
    page: filters.page,
    per_page: perPage,
  }

  if (filters.search.trim()) params.search = filters.search.trim()
  if (filters.severity) params.severity = filters.severity
  if (filters.category) params.category = filters.category
  if (filters.action) params.action = filters.action
  if (filters.module) params.module = filters.module
  if (filters.entity_type) params.auditable_type = filters.entity_type

  const actorId = Number.parseInt(filters.actor_id, 10)
  if (Number.isFinite(actorId) && actorId > 0) params.actor_id = actorId

  const shipmentId = Number.parseInt(filters.shipment_id, 10)
  if (Number.isFinite(shipmentId) && shipmentId > 0) params.shipment_id = shipmentId

  const userId = Number.parseInt(filters.user_id, 10)
  if (Number.isFinite(userId) && userId > 0) params.user_id = userId

  let dateFrom = filters.date_from
  let dateTo = filters.date_to
  if (filters.date_preset && filters.date_preset !== 'custom') {
    const range = auditDateRangeForPreset(filters.date_preset)
    dateFrom = range.date_from
    dateTo = range.date_to
  }
  if (dateFrom) params.date_from = dateFrom
  if (dateTo) params.date_to = dateTo

  return params
}

export function hasAdvancedAuditFilters(filters: AuditFilterState): boolean {
  return Boolean(
    filters.actor_id ||
      filters.action ||
      filters.module ||
      filters.entity_type ||
      filters.shipment_id ||
      filters.user_id
  )
}

export function countActiveAuditFilters(filters: AuditFilterState): number {
  return [
    filters.search,
    filters.severity,
    filters.category,
    filters.date_preset,
    filters.date_from,
    filters.date_to,
    filters.actor_id,
    filters.action,
    filters.module,
    filters.entity_type,
    filters.shipment_id,
    filters.user_id,
  ].filter((value) => Boolean(value && String(value).trim())).length
}

export function isSensitiveSeverityFilter(severity: string): boolean {
  return (SENSITIVE_AUDIT_SEVERITIES as readonly string[]).includes(severity)
}

export function isPrivilegedRoleAction(action: string): boolean {
  return action === 'ROLE_PRIVILEGED_ASSIGNED' || action === 'ROLE_PRIVILEGED_REMOVED'
}
