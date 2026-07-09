import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { usersApi } from '../api/users.api'
import { userKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import type {
  UpdateUserInput,
  UpdateUserStatusInput,
  AssignRolesInput,
  AssignPermissionsInput,
} from '../types/user.types'

// ── Read hooks ────────────────────────────────────────────────────────────────

export function useUsers(params?: PaginationParams) {
  return useQuery({
    queryKey: userKeys.list(params),
    queryFn: () => usersApi.getAll(params),
  })
}

export function useUser(id: number | undefined) {
  return useQuery({
    queryKey: userKeys.detail(id!),
    queryFn: () => usersApi.getById(id!),
    enabled: id !== undefined,
  })
}

export function useUserRoles(userId: number | undefined) {
  return useQuery({
    queryKey: [...userKeys.detail(userId!), 'roles'],
    queryFn: () => usersApi.getRoles(userId!),
    enabled: userId !== undefined,
  })
}

// ── Mutation hooks ────────────────────────────────────────────────────────────

export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateUserInput }) =>
      usersApi.update(id, data),
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      queryClient.setQueryData(userKeys.detail(updatedUser.id), updatedUser)
      toast.success('تم تحديث بيانات المستخدم')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث المستخدم'))
    },
  })
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateUserStatusInput }) =>
      usersApi.updateStatus(id, data),
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      queryClient.setQueryData(userKeys.detail(updatedUser.id), updatedUser)
      toast.success('تم تحديث حالة المستخدم')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل تحديث حالة المستخدم'))
    },
  })
}

export function useDeleteUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => usersApi.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      queryClient.removeQueries({ queryKey: userKeys.detail(deletedId) })
      toast.success('تم حذف المستخدم بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف المستخدم'))
    },
  })
}

export function useSyncUserRoles() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AssignRolesInput }) =>
      usersApi.syncRoles(id, data),
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      queryClient.setQueryData(userKeys.detail(updatedUser.id), updatedUser)
      toast.success('تم تحديث أدوار المستخدم')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل تحديث الأدوار'))
    },
  })
}

export function useSyncUserPermissions() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AssignPermissionsInput }) =>
      usersApi.syncPermissions(id, data),
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      queryClient.setQueryData(userKeys.detail(updatedUser.id), updatedUser)
      toast.success('تم تحديث صلاحيات المستخدم')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل تحديث الصلاحيات'))
    },
  })
}
