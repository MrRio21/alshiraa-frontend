import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { employeeDocumentService, employeeServiceStatus } from '../api/hrServices'
import { employeeKeys, hrDriverKeys } from './useHr'
import type { TerminateEmployeeInput } from '../types/hr.types'

export const employeeDocumentKeys = {
  list: (employeeId: number) => ['employees', employeeId, 'documents'] as const,
}

function useRefreshEmployees() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: employeeKeys.all })
    queryClient.invalidateQueries({ queryKey: hrDriverKeys.all })
  }
}

export function useTerminateEmployee() {
  const refresh = useRefreshEmployees()
  return useMutation({
    mutationFn: ({ employeeId, data }: { employeeId: number; data: TerminateEmployeeInput }) =>
      employeeServiceStatus.terminate(employeeId, data),
    onSuccess: () => {
      refresh()
      toast.success(t('تم إنهاء خدمة الموظف'))
    },
    onError: (error: unknown) => {
      if (getValidationErrors(error)) return
      toast.error(getErrorMessage(error, t('تعذر إنهاء الخدمة')))
    },
  })
}

export function useReinstateEmployee() {
  const refresh = useRefreshEmployees()
  return useMutation({
    mutationFn: (employeeId: number) => employeeServiceStatus.reinstate(employeeId),
    onSuccess: () => {
      refresh()
      toast.success(t('تمت إعادة الموظف للخدمة'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذرت إعادة الموظف للخدمة'))),
  })
}

export function useEmployeeDocuments(employeeId: number, enabled = true) {
  return useQuery({
    queryKey: employeeDocumentKeys.list(employeeId),
    queryFn: () => employeeDocumentService.list(employeeId),
    enabled: enabled && employeeId > 0,
  })
}

export function useUploadEmployeeDocument(employeeId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ name, file }: { name: string; file: File }) => employeeDocumentService.upload(employeeId, name, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: employeeDocumentKeys.list(employeeId) })
      toast.success(t('تم رفع المستند'))
    },
    onError: (error: unknown) => {
      if (getValidationErrors(error)) return
      toast.error(getErrorMessage(error, t('تعذر رفع المستند')))
    },
  })
}

export function useDeleteEmployeeDocument(employeeId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (documentId: number) => employeeDocumentService.remove(employeeId, documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: employeeDocumentKeys.list(employeeId) })
      toast.success(t('تم حذف المستند'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر حذف المستند'))),
  })
}
