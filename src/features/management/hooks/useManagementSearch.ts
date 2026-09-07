import { keepPreviousData, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { managementKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { managementService } from '../api/managementService'
import { MANAGEMENT_SEARCH_USE } from '../constants/permissions'
import { isSearchableQuery, normalizeSearchQuery } from '../utils/searchQuery'

export function useManagementSearch(query: string, enabled = true, debounceMs = 400) {
  const canSearch = useAuthStore((state) => state.hasPermission(MANAGEMENT_SEARCH_USE))
  const debouncedQuery = useDebouncedValue(query, debounceMs)
  const normalized = normalizeSearchQuery(debouncedQuery)
  const searchable = isSearchableQuery(normalized)

  const result = useQuery({
    queryKey: managementKeys.search(normalized),
    queryFn: () => managementService.search(normalized),
    enabled: enabled && canSearch && searchable,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && (error.response?.status === 403 || error.response?.status === 422)) {
        return false
      }
      return count < 1
    },
  })

  return {
    ...result,
    debouncedQuery: normalized,
    isSearchable: searchable,
  }
}
