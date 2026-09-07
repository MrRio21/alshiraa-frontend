import type { ExceptionListParams } from '../types/management.type'

export const AGE_RANGE_PRESETS = [
  { id: '', label: 'كل الأعمار' },
  { id: 'under_4h', label: 'أقل من 4 ساعات', max_age_minutes: 240 },
  { id: '4h_24h', label: 'من 4 إلى 24 ساعة', min_age_minutes: 240, max_age_minutes: 1440 },
  { id: 'over_1d', label: 'أكثر من يوم', min_age_minutes: 1440 },
  { id: 'over_2d', label: 'أكثر من يومين', min_age_minutes: 2880 },
] as const

export type AgeRangePresetId = (typeof AGE_RANGE_PRESETS)[number]['id']

export interface ExceptionFilterState {
  search: string
  severity: string
  category: string
  stage: string
  assignee_id: string
  department_id: string
  client_id: string
  age_range: AgeRangePresetId | string
  page: number
}

export const EMPTY_EXCEPTION_FILTERS: ExceptionFilterState = {
  search: '',
  severity: '',
  category: '',
  stage: '',
  assignee_id: '',
  department_id: '',
  client_id: '',
  age_range: '',
  page: 1,
}

function optionalPositiveInt(value: string | null): string {
  if (!value) return ''
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? String(parsed) : ''
}

export function exceptionFiltersFromSearchParams(params: URLSearchParams): ExceptionFilterState {
  const ageRange = params.get('age_range') ?? ''
  const knownAge = AGE_RANGE_PRESETS.some((preset) => preset.id === ageRange)

  return {
    search: params.get('search') ?? '',
    severity: params.get('severity') ?? '',
    category: params.get('category') ?? '',
    stage: params.get('stage') ?? '',
    assignee_id: optionalPositiveInt(params.get('assignee_id')),
    department_id: optionalPositiveInt(params.get('department_id')),
    client_id: optionalPositiveInt(params.get('client_id')),
    age_range: knownAge ? ageRange : '',
    page: Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1),
  }
}

export function exceptionFiltersToSearchParams(filters: ExceptionFilterState): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.search.trim()) params.set('search', filters.search.trim())
  if (filters.severity) params.set('severity', filters.severity)
  if (filters.category) params.set('category', filters.category)
  if (filters.stage) params.set('stage', filters.stage)
  if (filters.assignee_id) params.set('assignee_id', filters.assignee_id)
  if (filters.department_id) params.set('department_id', filters.department_id)
  if (filters.client_id) params.set('client_id', filters.client_id)
  if (filters.age_range) params.set('age_range', filters.age_range)
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

export function exceptionFiltersToApiParams(
  filters: ExceptionFilterState,
  perPage = 25
): ExceptionListParams {
  const preset = AGE_RANGE_PRESETS.find((item) => item.id === filters.age_range)
  const params: ExceptionListParams = {
    page: filters.page,
    per_page: perPage,
  }

  if (filters.search.trim()) params.search = filters.search.trim()
  if (filters.severity) params.severity = filters.severity
  if (filters.category) params.category = filters.category
  if (filters.stage) params.stage = filters.stage

  const assigneeId = Number.parseInt(filters.assignee_id, 10)
  if (Number.isFinite(assigneeId) && assigneeId > 0) params.assignee_id = assigneeId

  const departmentId = Number.parseInt(filters.department_id, 10)
  if (Number.isFinite(departmentId) && departmentId > 0) params.department_id = departmentId

  const clientId = Number.parseInt(filters.client_id, 10)
  if (Number.isFinite(clientId) && clientId > 0) params.client_id = clientId

  if (preset && 'min_age_minutes' in preset && preset.min_age_minutes != null) {
    params.min_age_minutes = preset.min_age_minutes
  }
  if (preset && 'max_age_minutes' in preset && preset.max_age_minutes != null) {
    params.max_age_minutes = preset.max_age_minutes
  }

  return params
}

export function hasAdvancedExceptionFilters(filters: ExceptionFilterState): boolean {
  return Boolean(
    filters.category ||
      filters.assignee_id ||
      filters.department_id ||
      filters.client_id ||
      filters.age_range
  )
}

export function countActiveExceptionFilters(filters: ExceptionFilterState): number {
  return [
    filters.search,
    filters.severity,
    filters.category,
    filters.stage,
    filters.assignee_id,
    filters.department_id,
    filters.client_id,
    filters.age_range,
  ].filter((value) => Boolean(value && String(value).trim())).length
}
