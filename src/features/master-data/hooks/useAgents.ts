import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { agentService } from '../api'
import { agentKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreateAgentInput, UpdateAgentInput } from '../types'

export function useAgents(params?: PaginationParams) {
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
    enabled: id !== undefined,
  })
}

export function useCreateAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateAgentInput) => agentService.create(data),
    onSuccess: (newAgent) => {
      queryClient.invalidateQueries({ queryKey: agentKeys.lists() })
      queryClient.setQueryData(agentKeys.detail(newAgent.id), newAgent)
      toast.success('تم إضافة الوكيل بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة الوكيل'))
    },
  })
}

export function useUpdateAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateAgentInput }) =>
      agentService.update(id, data),
    onSuccess: (updatedAgent) => {
      queryClient.invalidateQueries({ queryKey: agentKeys.lists() })
      queryClient.setQueryData(agentKeys.detail(updatedAgent.id), updatedAgent)
      toast.success('تم تحديث بيانات الوكيل')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث الوكيل'))
    },
  })
}

export function useDeleteAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => agentService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: agentKeys.lists() })
      queryClient.removeQueries({ queryKey: agentKeys.detail(deletedId) })
      toast.success('تم حذف الوكيل بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف الوكيل'))
    },
  })
}
