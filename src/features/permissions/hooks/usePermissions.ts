import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { permissionsApi } from '../api/permissions.api'
import { permissionKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import { normalizeGroupedPermissions, extractFlatPermissions } from '../utils/permissionGrouping'
import type { CreatePermissionInput, PermissionListParams } from '../types/permission.types'
import { t } from '@/i18n/t'

function shouldSkipMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

/** Grouped permissions for the standalone Permissions management page. */
export function usePermissions(params?: PermissionListParams, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...permissionKeys.lists(), params] as const,
    queryFn: () => permissionsApi.getAll(params),
    select: normalizeGroupedPermissions,
    enabled: options?.enabled ?? true,
  })
}

/**
 * Full permission list (flat), used for role assignment checkboxes and the
 * user direct-permissions selector.
 */
export function useAllPermissions(params?: PermissionListParams) {
  return useQuery({
    queryKey: permissionKeys.all(params),
    queryFn: () => permissionsApi.getFullList(params),
    select: extractFlatPermissions,
    staleTime: 1000 * 60 * 10,
  })
}

export function usePermission(id: number | undefined) {
  return useQuery({
    queryKey: permissionKeys.detail(id!),
    queryFn: () => permissionsApi.getById(id!),
    enabled: id !== undefined,
  })
}

export function useCreatePermission() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreatePermissionInput) => permissionsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: permissionKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['permissions', 'all'] })
      toast.success(t('تم إضافة الصلاحية بنجاح'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل إضافة الصلاحية')))
    },
  })
}

export function useDeletePermission() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => permissionsApi.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: permissionKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['permissions', 'all'] })
      queryClient.removeQueries({ queryKey: permissionKeys.detail(deletedId) })
      toast.success(t('تم حذف الصلاحية بنجاح'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل حذف الصلاحية — قد تكون مرتبطة بأدوار أو مستخدمين')))
    },
  })
}
