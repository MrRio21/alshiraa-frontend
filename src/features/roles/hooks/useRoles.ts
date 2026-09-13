import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { rolesApi } from '../api/roles.api'
import { roleKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreateRoleInput, UpdateRoleInput } from '../types/role.types'
import { t } from '@/i18n/t'

function shouldSkipMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

const SYSTEM_ROLE_CONFLICT_MESSAGE =
  'لا يمكن تعديل أو حذف أدوار النظام الأساسية (developer، super-admin، admin، manager، viewer، client)'

function getRoleMutationErrorMessage(error: unknown, fallback: string): string {
  if (isGloballyHandledHttpError(error, 409)) {
    return getErrorMessage(error, SYSTEM_ROLE_CONFLICT_MESSAGE)
  }
  const fieldErrors = getValidationErrors(error)
  if (fieldErrors) {
    return Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة')
  }
  return getErrorMessage(error, fallback)
}

export function useRoles(params?: PaginationParams, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: roleKeys.list(params),
    queryFn: () => rolesApi.getAll(params),
    enabled: options?.enabled ?? true,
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
      toast.success(t('تم إنشاء الدور بنجاح'))
    },
    onError: (error: unknown) => {
      if (isGloballyHandledHttpError(error, 403) || isGloballyHandledHttpError(error, 409)) return
      if (getValidationErrors(error)) return
      toast.error(getRoleMutationErrorMessage(error, t('فشل إنشاء الدور')))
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
      toast.success(t('تم تحديث الدور بنجاح'))
    },
    onError: (error: unknown) => {
      if (isGloballyHandledHttpError(error, 403) || isGloballyHandledHttpError(error, 409)) return
      if (getValidationErrors(error)) return
      toast.error(getRoleMutationErrorMessage(error, t('فشل تحديث الدور')))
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
      toast.success(t('تم حذف الدور بنجاح'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getRoleMutationErrorMessage(error, t('فشل حذف الدور')))
    },
  })
}
