import { useQuery } from '@tanstack/react-query'
import { clientService } from '../api/clientService'

/** Fetches the suggested code for a new client. Always fresh, never cached. */
export function useNextClientCode(enabled: boolean) {
  return useQuery({
    queryKey: ['clients', 'next-code'],
    queryFn: clientService.getNextCode,
    enabled,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
}
