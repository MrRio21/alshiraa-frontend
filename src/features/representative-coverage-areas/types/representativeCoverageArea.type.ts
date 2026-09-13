import type { PaginationParams } from '@/types/api.type'

/** GET /representative-coverage-areas — lookup used by employee create/edit. */
export interface RepresentativeCoverageArea {
  id: number
  code?: string | null
  name?: string | null
  name_ar?: string | null
  name_en?: string | null
  is_active?: boolean
}

export interface RepresentativeCoverageAreaListParams extends PaginationParams {
  is_active?: boolean | string
}

export function getCoverageAreaDisplayName(
  area?: Pick<RepresentativeCoverageArea, 'name' | 'name_ar' | 'name_en' | 'code'> | null
): string {
  if (!area) return '—'
  return area.name_ar?.trim() || area.name?.trim() || area.name_en?.trim() || area.code?.trim() || '—'
}
