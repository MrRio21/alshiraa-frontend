import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { agentService } from '../api/agentService'
import { agentKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { AgentListParams, CreateAgentInput, UpdateAgentInput } from '../types/agent.type'
import { t } from '@/i18n/t'

export function useAgents(params?: AgentListParams) {
  return useQuery({
    queryKey: agentKeys.list(params),
    queryFn: () => agentService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useAgent(id: number | undefined) {
  return useQuery({
    queryKey: agentKeys.detail(id!),
    queryFn: () => agentService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateAgentInput) => agentService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: agentKeys.lists() })
      toast.success(t('تم إضافة الوكيل بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة الوكيل')))
    },
  })
}

export function useUpdateAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateAgentInput }) =>
      agentService.update(id, data),
    onSuccess: (agent) => {
      queryClient.invalidateQueries({ queryKey: agentKeys.lists() })
      queryClient.setQueryData(agentKeys.detail(agent.id), agent)
      toast.success(t('تم تحديث الوكيل بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث الوكيل')))
    },
  })
}

export function useDeleteAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => agentService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: agentKeys.lists() })
      toast.success(t('تم حذف الوكيل بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف الوكيل')))
    },
  })
}
