import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { terminalService } from '../api'
import { terminalKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreateTerminalInput, UpdateTerminalInput } from '../types'

export function useTerminals(params?: PaginationParams) {
  return useQuery({
    queryKey: terminalKeys.list(params),
    queryFn: () => terminalService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

/** Filter terminals by port — useful for cascading selects in forms. */
export function useTerminalsByPort(portId: number | undefined) {
  return useQuery({
    queryKey: [...terminalKeys.lists(), { port_id: portId }],
    queryFn: () => terminalService.getAll({ per_page: 100 }),
    enabled: portId !== undefined,
    select: (data) => ({
      ...data,
      data: data.data.filter((t) => t.port_id === portId),
    }),
  })
}

export function useTerminal(id: number | undefined) {
  return useQuery({
    queryKey: terminalKeys.detail(id!),
    queryFn: () => terminalService.getById(id!),
    enabled: id !== undefined,
  })
}

export function useCreateTerminal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateTerminalInput) => terminalService.create(data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: terminalKeys.lists() })
      queryClient.setQueryData(terminalKeys.detail(record.id), record)
      toast.success('تم إضافة المحطة بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة المحطة'))
    },
  })
}

export function useUpdateTerminal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTerminalInput }) =>
      terminalService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: terminalKeys.lists() })
      queryClient.setQueryData(terminalKeys.detail(record.id), record)
      toast.success('تم تحديث بيانات المحطة')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث المحطة'))
    },
  })
}

export function useDeleteTerminal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => terminalService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: terminalKeys.lists() })
      queryClient.removeQueries({ queryKey: terminalKeys.detail(deletedId) })
      toast.success('تم حذف المحطة بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف المحطة'))
    },
  })
}
