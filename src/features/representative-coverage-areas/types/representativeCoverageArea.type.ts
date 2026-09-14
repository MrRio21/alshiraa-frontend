import type { PaginationParams } from '@/types/api.type'

/**
 * RepresentativeCoverageAreaResource — GET /representative-coverage-areas
 * Nested UserResource.representative_coverage_areas omits locale `name` and timestamps.
 */
export interface RepresentativeCoverageArea {
  id: number
  code: string
  name?: string
  name_ar: string
  name_en: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

/** Same V5 list filters as other master-data indexes (`status=active|inactive|all`). */
export type RepresentativeCoverageAreaListParams = PaginationParams

export function getCoverageAreaDisplayName(
  area?: Pick<RepresentativeCoverageArea, 'name' | 'name_ar' | 'name_en' | 'code'> | null
): string {
  if (!area) return '—'
  return area.name_ar?.trim() || area.name?.trim() || area.name_en?.trim() || area.code?.trim() || '—'
}
