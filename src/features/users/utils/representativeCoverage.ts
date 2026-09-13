import { REPRESENTATIVE_DEPARTMENT_CODE } from '@/features/departments/types/department.type'
import type { RepresentativeCoverageArea } from '@/features/representative-coverage-areas/types/representativeCoverageArea.type'
import type { User } from '../types/user.types'

export function isRepresentativeDepartmentCode(code?: string | null): boolean {
  const normalized = code?.trim().toLowerCase()
  return normalized === REPRESENTATIVE_DEPARTMENT_CODE || normalized === 'rep'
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

export function extractCoverageAreaIds(
  user?: Pick<User, 'representative_coverage_area_ids' | 'representative_coverage_areas'> | null
): number[] {
  if (!user) return []
  const fromIds = (user.representative_coverage_area_ids ?? [])
    .map(asPositiveId)
    .filter((id): id is number => id != null)
  if (fromIds.length > 0) return Array.from(new Set(fromIds))

  const fromAreas = (user.representative_coverage_areas ?? [])
    .map((area) => asPositiveId(typeof area === 'number' ? area : area.id))
    .filter((id): id is number => id != null)
  return Array.from(new Set(fromAreas))
}

export function coverageAreasForUser(
  user?: Pick<User, 'representative_coverage_areas'> | null
): RepresentativeCoverageArea[] {
  return (user?.representative_coverage_areas ?? []).filter(
    (area): area is RepresentativeCoverageArea =>
      Boolean(area && typeof area === 'object' && asPositiveId(area.id) != null)
  )
}

/** Include coverage IDs only when the selected department is Representative. */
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
