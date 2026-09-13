import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { terminalService } from '../api/terminalService'
import { terminalKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  TerminalListParams,
  CreateTerminalInput,
  UpdateTerminalInput,
} from '../types/terminal.type'
import { t } from '@/i18n/t'

export function useTerminals(params?: TerminalListParams) {
  return useQuery({
    queryKey: terminalKeys.list(params),
    queryFn: () => terminalService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useTerminal(id: number | undefined) {
  return useQuery({
    queryKey: terminalKeys.detail(id!),
    queryFn: () => terminalService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateTerminal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateTerminalInput) => terminalService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: terminalKeys.lists() })
      toast.success(t('تم إضافة المحطة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة المحطة')))
    },
  })
}

export function useUpdateTerminal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTerminalInput }) =>
      terminalService.update(id, data),
    onSuccess: (terminal) => {
      queryClient.invalidateQueries({ queryKey: terminalKeys.lists() })
      queryClient.setQueryData(terminalKeys.detail(terminal.id), terminal)
      toast.success(t('تم تحديث المحطة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث المحطة')))
    },
  })
}

export function useDeleteTerminal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => terminalService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: terminalKeys.lists() })
      toast.success(t('تم حذف المحطة بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف المحطة')))
    },
  })
}
