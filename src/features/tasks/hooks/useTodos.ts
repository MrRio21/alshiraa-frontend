import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { todoKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { todoService } from '../api/todoService'
import { TODO_PERMISSIONS } from '../constants/todo.constants'
import type {
  CreateTodoPayload,
  TodoListParams,
  UpdateTodoPayload,
} from '../types/todo.type'
import { t } from '@/i18n/t'

export function useMyTodos(params?: TodoListParams, enabled = true) {
  const canMy = useAuthStore((state) => state.hasPermission(TODO_PERMISSIONS.my))
  return useQuery({
    queryKey: todoKeys.my(params),
    queryFn: () => todoService.listMine(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canMy,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useTodos(params?: TodoListParams, enabled = true) {
  const canIndex = useAuthStore((state) => state.hasPermission(TODO_PERMISSIONS.index))
  return useQuery({
    queryKey: todoKeys.list(params),
    queryFn: () => todoService.list(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useTodo(id: number | undefined, enabled = true) {
  const canShow = useAuthStore((state) =>
    state.hasAnyPermission([TODO_PERMISSIONS.show, TODO_PERMISSIONS.index, TODO_PERMISSIONS.my])
  )
  return useQuery({
    queryKey: todoKeys.detail(id!),
    queryFn: () => todoService.getById(id!, { skipGlobalErrorHandler: true }),
    enabled: enabled && canShow && id !== undefined && id > 0,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useCreateTodo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateTodoPayload) =>
      todoService.create(payload, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: todoKeys.all })
      toast.success(t('تم إنشاء المهمة'))
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لإنشاء مهمة'))
        return
      }
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('تعذر إنشاء المهمة')))
    },
  })
}

export function useUpdateTodo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateTodoPayload }) =>
      todoService.update(id, payload, { skipGlobalErrorHandler: true }),
    onSuccess: (todo) => {
      queryClient.invalidateQueries({ queryKey: todoKeys.all })
      queryClient.setQueryData(todoKeys.detail(todo.id), todo)
      toast.success(t('تم تحديث المهمة'))
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لتحديث المهمة'))
        return
      }
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('تعذر تحديث المهمة')))
    },
  })
}

export function useDeleteTodo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => todoService.remove(id, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: todoKeys.all })
      toast.success(t('تم حذف المهمة'))
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لحذف المهمة'))
        return
      }
      toast.error(getErrorMessage(error, t('تعذر حذف المهمة')))
    },
  })
}
