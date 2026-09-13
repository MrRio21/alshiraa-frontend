import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { usersApi } from '../api/users.api'
import { userKeys, authKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import { normalizeUserAccess } from '../utils/normalizeUserAccess'
import {
  getDeleteUserErrorMessage,
  getSyncRolesErrorMessage,
} from '../utils/privilegedUserProtection'
import { refreshAuthSession } from '@/features/auth/utils/refreshAuthSession'
import { useAuthStore } from '@/store/authStore'
import type { UserListParams } from '../types/user.types'
import type {
  CreateUserInput,
  UpdateUserInput,
  UpdateUserStatusInput,
  AssignRolesInput,
  AssignPermissionsInput,
  User,
} from '../types/user.types'
import { t } from '@/i18n/t'

// ── Read hooks ────────────────────────────────────────────────────────────────

export function useUsers(
  params?: UserListParams,
  options?: { enabled?: boolean; skipGlobalErrorHandler?: boolean }
) {
  return useQuery({
    queryKey: userKeys.list(params),
    queryFn: () =>
      usersApi.getAll(params, { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }),
    enabled: options?.enabled ?? true,
  })
}

export function useUser(id: number | undefined) {
  return useQuery({
    queryKey: userKeys.detail(id!),
    queryFn: () => usersApi.getById(id!),
    enabled: id !== undefined,
  })
}

/** Roles + effective permissions for a single user, normalized for the UI. */
export function useUserRolesAndPermissions(userId: number | undefined) {
  return useQuery({
    queryKey: userKeys.access(userId ?? 0),
    queryFn: async () => normalizeUserAccess(await usersApi.getRoles(userId!)),
    enabled: userId !== undefined && userId > 0,
  })
}

async function invalidateUserAccessQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: number
) {
  await queryClient.invalidateQueries({ queryKey: userKeys.access(userId) })
  await queryClient.invalidateQueries({ queryKey: userKeys.detail(userId) })
  await queryClient.invalidateQueries({ queryKey: userKeys.lists() })
  await queryClient.refetchQueries({ queryKey: userKeys.access(userId) })
  await queryClient.refetchQueries({ queryKey: userKeys.lists() })
}

async function refreshAuthIfCurrentUser(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: number
) {
  const currentUserId = useAuthStore.getState().user?.id
  if (currentUserId === userId) {
    await refreshAuthSession(queryClient)
  }
}

function shouldSkipMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

// ── Mutation hooks ────────────────────────────────────────────────────────────

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateUserInput) => usersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      queryClient.refetchQueries({ queryKey: userKeys.lists() })
      toast.success(t('تم إنشاء المستخدم بنجاح'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل إنشاء المستخدم')))
    },
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateUserInput }) =>
      usersApi.update(id, data),
    onSuccess: async (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      queryClient.refetchQueries({ queryKey: userKeys.lists() })
      queryClient.setQueryData(userKeys.detail(updatedUser.id), updatedUser)
      await refreshAuthIfCurrentUser(queryClient, updatedUser.id)
      toast.success(t('تم تحديث بيانات المستخدم'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث المستخدم')))
    },
  })
}

export function useChangeUserStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateUserStatusInput }) =>
      usersApi.updateStatus(id, data),
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      queryClient.refetchQueries({ queryKey: userKeys.lists() })
      queryClient.setQueryData(userKeys.detail(updatedUser.id), updatedUser)
      toast.success(t('تم تحديث حالة المستخدم'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث حالة المستخدم')))
    },
  })
}

export function useDeleteUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => usersApi.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      queryClient.refetchQueries({ queryKey: userKeys.lists() })
      queryClient.removeQueries({ queryKey: userKeys.detail(deletedId) })
      queryClient.removeQueries({ queryKey: userKeys.access(deletedId) })
      toast.success(t('تم حذف المستخدم بنجاح'))
    },
    onError: (error: unknown, deletedId) => {
      void queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: userKeys.detail(deletedId) })
      void queryClient.invalidateQueries({ queryKey: userKeys.access(deletedId) })
      toast.error(getDeleteUserErrorMessage(error))
    },
  })
}

/** PUT /users/:id/roles — replaces all roles currently assigned to the user. */
export function useSyncUserRoles() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AssignRolesInput }) =>
      usersApi.syncRoles(id, data),
    onSuccess: async (rawAccess, { id }) => {
      const access = normalizeUserAccess(rawAccess)
      queryClient.setQueryData(userKeys.access(id), access)
      queryClient.setQueryData(userKeys.detail(id), (old: User | undefined) =>
        old ? { ...old, roles: access.roles } : old
      )
      await invalidateUserAccessQueries(queryClient, id)
      await refreshAuthIfCurrentUser(queryClient, id)
      toast.success(t('تم تحديث أدوار المستخدم'))
    },
    onError: (error: unknown, { id }) => {
      void queryClient.invalidateQueries({ queryKey: userKeys.access(id) })
      void queryClient.invalidateQueries({ queryKey: userKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: userKeys.lists() })
      toast.error(getSyncRolesErrorMessage(error))
    },
  })
}

/** PUT /users/:id/permissions — replaces all direct permission exceptions. */
export function useSyncUserPermissions() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AssignPermissionsInput }) =>
      usersApi.syncPermissions(id, data),
    onSuccess: async (rawAccess, { id }) => {
      const access = normalizeUserAccess(rawAccess)
      queryClient.setQueryData(userKeys.access(id), access)
      await invalidateUserAccessQueries(queryClient, id)
      await refreshAuthIfCurrentUser(queryClient, id)
      toast.success(t('تم تحديث الصلاحيات المباشرة للمستخدم'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث الصلاحيات')))
    },
  })
}

// Re-export auth key for callers that invalidate after profile changes
export { authKeys }
