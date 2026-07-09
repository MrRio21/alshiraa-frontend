import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { permissionsApi } from '../api/permissions.api'
import { permissionKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type { CreatePermissionInput } from '../types/permission.types'

export function usePermissions(params?: PaginationParams) {
  return useQuery({
    queryKey: permissionKeys.list(params),
    queryFn: () => permissionsApi.getAll(params),
  })
}

/**
 * Fetches the full unpaginated list of permissions.
 * Used for role assignment checkboxes / dropdowns — needs all items at once.
 */
export function useAllPermissions() {
  return useQuery({
    queryKey: ['permissions', 'all'],
    queryFn: () => permissionsApi.getFullList(),
    staleTime: 1000 * 60 * 10,
  })
}

export function useCreatePermission() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreatePermissionInput) => permissionsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: permissionKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['permissions', 'all'] })
      toast.success('تم إضافة الصلاحية بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة الصلاحية'))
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
      toast.success('تم حذف الصلاحية بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف الصلاحية'))
    },
  })
}
