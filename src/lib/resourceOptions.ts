import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { axiosInstance } from '@/lib/axios'

export interface ResourceOption {
  id: number
  name: string
  /** Present only for endpoints that return it (e.g. sub-clients). */
  code?: string
}

export type ResourceOptionParams = Record<string, string | number | boolean | null | undefined>

export function normalizeResourceOptions(raw: unknown): ResourceOption[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)
      ? ((raw as { items: unknown[] }).items)
      : []

  return list.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const row = item as { id?: unknown; name?: unknown; code?: unknown }
    const id = Number(row.id)
    if (!Number.isFinite(id) || id < 1) return []
    const code = row.code == null ? '' : String(row.code).trim()
    return [{ id, name: String(row.name ?? '').trim() || `#${id}`, ...(code ? { code } : {}) }]
  })
}

export async function fetchResourceOptions(
  resourcePath: string,
  params?: ResourceOptionParams,
  config?: { skipGlobalErrorHandler?: boolean }
): Promise<ResourceOption[]> {
  const res = await axiosInstance.get<unknown>(`/${resourcePath.replace(/^\//, '')}/options`, {
    params,
    skipGlobalErrorHandler: config?.skipGlobalErrorHandler,
  })
  return normalizeResourceOptions(res.data)
}

export function useResourceOptions(
  resourcePath: string,
  params?: ResourceOptionParams,
  options?: { enabled?: boolean; skipGlobalErrorHandler?: boolean }
) {
  const enabled = options?.enabled ?? true
  return useQuery({
    queryKey: ['resource-options', resourcePath, params],
    queryFn: () =>
      fetchResourceOptions(resourcePath, params, {
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
      }),
    enabled,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
