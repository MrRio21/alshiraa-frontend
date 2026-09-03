import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  CreateTodoPayload,
  Todo,
  TodoListParams,
  UpdateTodoPayload,
} from '../types/todo.type'

export const todoService = {
  list: async (
    params?: TodoListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<Todo>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Todo>>('/todos', {
      params,
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return normalizePaginatedResponse(res.data)
  },

  listMine: async (
    params?: TodoListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<Todo>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Todo>>('/todos/my', {
      params,
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return normalizePaginatedResponse(res.data)
  },

  create: async (
    payload: CreateTodoPayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<Todo> => {
    const res = await axiosInstance.post<Todo>('/todos', payload, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  update: async (
    id: number,
    payload: UpdateTodoPayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<Todo> => {
    const res = await axiosInstance.patch<Todo>(`/todos/${id}`, payload, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  getById: async (
    id: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<Todo> => {
    const res = await axiosInstance.get<Todo>(`/todos/${id}`, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  remove: async (
    id: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<void> => {
    await axiosInstance.delete(`/todos/${id}`, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
  },
}
