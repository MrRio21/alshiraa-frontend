import { useQuery } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { getDrivers } from '../api/getDrivers'

export function useDrivers(page = 1) {
  return useQuery({
    queryKey: ['drivers', page],
    queryFn: () => getDrivers(page),
    placeholderData: keepPreviousData,
  })
}
