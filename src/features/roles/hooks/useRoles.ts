import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { rolesApi } from '../api/roles.api'
import { roleKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreateRoleInput, UpdateRoleInput } from '../types/role.types'

export function useRoles(params?: PaginationParams) {
  return useQuery({
    queryKey: roleKeys.list(params),
    queryFn: () => rolesApi.getAll(params),
  })
}

export function useRole(id: number | undefined) {
  return useQuery({
    queryKey: roleKeys.detail(id!),
    queryFn: () => rolesApi.getById(id!),
    enabled: id !== undefined,
  })
}

export function useCreateRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateRoleInput) => rolesApi.create(data),
    onSuccess: (role) => {
      queryClient.invalidateQueries({ queryKey: roleKeys.lists() })
      queryClient.setQueryData(roleKeys.detail(role.id), role)
      toast.success('تم إنشاء الدور بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إنشاء الدور'))
    },
  })
}

export function useUpdateRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateRoleInput }) =>
      rolesApi.update(id, data),
    onSuccess: (role) => {
      queryClient.invalidateQueries({ queryKey: roleKeys.lists() })
      queryClient.setQueryData(roleKeys.detail(role.id), role)
      toast.success('تم تحديث الدور بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث الدور'))
    },
  })
}

export function useDeleteRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => rolesApi.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: roleKeys.lists() })
      queryClient.removeQueries({ queryKey: roleKeys.detail(deletedId) })
      toast.success('تم حذف الدور بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف الدور'))
    },
  })
}
