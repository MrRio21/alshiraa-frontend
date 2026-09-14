import { REPRESENTATIVE_DEPARTMENT_CODE } from '@/features/departments/types/department.type'
import type { RepresentativeCoverageArea } from '@/features/representative-coverage-areas/types/representativeCoverageArea.type'
import type { User } from '../types/user.types'

export function isRepresentativeDepartmentCode(code?: string | null): boolean {
  return code?.trim().toLowerCase() === REPRESENTATIVE_DEPARTMENT_CODE
}

export function isRepresentativeDepartment(
  departmentId: number | null | undefined,
  departments: Array<{ id: number; code?: string | null }>,
  fallback?: { id: number; code?: string | null } | null
): boolean {
  if (departmentId == null || departmentId <= 0) return false
  const match = departments.find((department) => department.id === departmentId)
  if (match) return isRepresentativeDepartmentCode(match.code)
  if (fallback?.id === departmentId) return isRepresentativeDepartmentCode(fallback.code)
  return false
}

function asPositiveId(value: unknown): number | null {
  const id = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(id) && id > 0 ? id : null
}

/** UserResource exposes coverage as `representative_coverage_areas`, not ids. */
export function extractCoverageAreaIds(
  user?: Pick<User, 'representative_coverage_areas'> | null
): number[] {
  if (!user) return []
  const ids = (user.representative_coverage_areas ?? [])
    .map((area) => asPositiveId(area?.id))
    .filter((id): id is number => id != null)
  return Array.from(new Set(ids))
}

export function coverageAreasForUser(
  user?: Pick<User, 'representative_coverage_areas'> | null
): RepresentativeCoverageArea[] {
  return (user?.representative_coverage_areas ?? []).filter(
    (area): area is RepresentativeCoverageArea =>
      Boolean(area && typeof area === 'object' && asPositiveId(area.id) != null)
  )
}

/**
 * Create/update write field. Omit when the target department is not Representative —
 * Backend rejects non-empty ids for other departments and clears coverage itself
 * when the department leaves Representative.
 */
export function coveragePayload(
  isRepresentative: boolean,
  ids: number[]
): { representative_coverage_area_ids?: number[] } {
  if (!isRepresentative) return {}
  return { representative_coverage_area_ids: ids }
}

export function mapCoverageFieldError(field: string): 'representative_coverage_area_ids' | null {
  return field === 'representative_coverage_area_ids' ||
    field.startsWith('representative_coverage_area_ids.')
    ? 'representative_coverage_area_ids'
    : null
}
