import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { representativeCoverageAreaKeys } from '@/lib/query-keys'
import { representativeCoverageAreaService } from '../api/representativeCoverageAreaService'
import type { RepresentativeCoverageAreaListParams } from '../types/representativeCoverageArea.type'

export function useRepresentativeCoverageAreas(
  params?: RepresentativeCoverageAreaListParams,
  enabled = true
) {
  return useQuery({
    queryKey: representativeCoverageAreaKeys.list(params),
    queryFn: () => representativeCoverageAreaService.getAll(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}
