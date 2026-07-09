import { useQuery } from '@tanstack/react-query'
import { agentService } from '../api/agentService'
import { agentKeys } from '@/lib/query-keys'

export function useAgent(id: number | undefined) {
  return useQuery({
    queryKey: agentKeys.detail(id!),
    queryFn: () => agentService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}
