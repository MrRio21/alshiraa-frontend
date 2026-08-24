import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { departmentService } from '../api/departmentService'
import { departmentKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import {
  type ChangeDepartmentStatusInput,
  type CreateDepartmentInput,
  type DepartmentListParams,
  type UpdateDepartmentInput,
} from '../types/department.type'

export function useDepartments(
  params?: DepartmentListParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: departmentKeys.list(params),
    queryFn: () => departmentService.getAll(params),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  })
}

export function useDepartment(id: number | undefined) {
  return useQuery({
    queryKey: departmentKeys.detail(id!),
    queryFn: () => departmentService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

function toastOrValidation(error: unknown, fallback: string) {
  const fieldErrors = getValidationErrors(error)
  if (fieldErrors) {
    toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
    return
  }
  toast.error(getErrorMessage(error, fallback))
}

export function useCreateDepartment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateDepartmentInput) => departmentService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: departmentKeys.lists() })
      toast.success('تم إضافة القسم بنجاح')
    },
    onError: (error: unknown) => toastOrValidation(error, 'فشل إضافة القسم'),
  })
}

export function useUpdateDepartment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateDepartmentInput }) =>
      departmentService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: departmentKeys.lists() })
      queryClient.setQueryData(departmentKeys.detail(record.id), record)
      toast.success('تم تحديث القسم بنجاح')
    },
    onError: (error: unknown) => toastOrValidation(error, 'فشل تحديث القسم'),
  })
}

export function useChangeDepartmentStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ChangeDepartmentStatusInput }) =>
      departmentService.changeStatus(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: departmentKeys.lists() })
      queryClient.setQueryData(departmentKeys.detail(record.id), record)
      toast.success(record.is_active ? 'تم تفعيل القسم' : 'تم إيقاف القسم')
    },
    onError: (error: unknown) => toastOrValidation(error, 'فشل تحديث حالة القسم'),
  })
}
