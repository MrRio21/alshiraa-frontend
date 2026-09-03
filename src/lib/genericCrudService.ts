import { axiosInstance } from './axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from './normalizePagination'
import type {
  BaseEntity,
  CreateInput,
  UpdateInput,
  PaginationParams,
  PaginatedResponse,
} from '@/types/api.type'

// ── Service factory ───────────────────────────────────────────────────────────

/**
 * Creates a fully-typed, zero-boilerplate CRUD service for any REST resource.
 *
 * Type parameters:
 *  - `T`       — The full entity shape returned by the API (must extend BaseEntity).
 *  - `TCreate` — Payload for POST. Defaults to `CreateInput<T>` (strips id/timestamps).
 *  - `TUpdate` — Payload for PUT. Defaults to `UpdateInput<T>` (partial of TCreate).
 *
 * Override `TCreate` / `TUpdate` only when the server expects a shape that
 * differs from a simple field-strip (e.g., a relation FK instead of its
 * computed display name).
 *
 * @example — zero-override case
 * export const agentService = createCrudService<Agent>('/agents')
 *
 * @example — custom create shape
 * export const terminalService = createCrudService<Terminal, CreateTerminalInput>('/terminals')
 */
export function createCrudService<
  T extends BaseEntity,
  TCreate = CreateInput<T>,
  TUpdate = UpdateInput<T>,
>(endpoint: string) {
  return {
    /**
     * GET /endpoint
     * Fetches a paginated list. All params are optional and forwarded as
     * query-string: page, per_page, search, sort_by, sort_dir, status.
     */
    getAll: async (
      params?: PaginationParams,
      config?: { skipGlobalErrorHandler?: boolean }
    ): Promise<PaginatedResponse<T>> => {
      const res = await axiosInstance.get<LaravelPaginatedPayload<T>>(endpoint, {
        params,
        skipGlobalErrorHandler: config?.skipGlobalErrorHandler,
      })
      return normalizePaginatedResponse(res.data)
    },

    /**
     * GET /endpoint/:id
     * Fetches a single record by primary key.
     */
    getById: async (id: number): Promise<T> => {
      const res = await axiosInstance.get<T>(`${endpoint}/${id}`)
      return res.data
    },

    /**
     * POST /endpoint
     * Creates a new record and returns the persisted entity.
     */
    create: async (data: TCreate): Promise<T> => {
      const res = await axiosInstance.post<T>(endpoint, data)
      return res.data
    },

    /**
     * PUT /endpoint/:id
     * Full replacement update — sends all fields.
     * Use PATCH semantics by passing `UpdateInput<T>` (all fields optional).
     */
    update: async (id: number, data: TUpdate): Promise<T> => {
      const res = await axiosInstance.put<T>(`${endpoint}/${id}`, data)
      return res.data
    },

    /**
     * DELETE /endpoint/:id
     * Permanently removes the record. Named `remove` (delete is reserved).
     */
    remove: async (id: number): Promise<void> => {
      await axiosInstance.delete(`${endpoint}/${id}`)
    },
  } as const
}

// ── Static type of the returned service object ───────────────────────────────

/**
 * Inferred type of the object returned by `createCrudService`.
 * Useful when you need to type a service variable explicitly.
 *
 * @example
 * const agentService: CrudService<Agent> = createCrudService<Agent>('/agents')
 */
export type CrudService<
  T extends BaseEntity,
  TCreate = CreateInput<T>,
  TUpdate = UpdateInput<T>,
> = {
  getAll: (params?: PaginationParams) => Promise<PaginatedResponse<T>>
  getById: (id: number) => Promise<T>
  create: (data: TCreate) => Promise<T>
  update: (id: number, data: TUpdate) => Promise<T>
  remove: (id: number) => Promise<void>
}

// ── React Query key factory ───────────────────────────────────────────────────

/**
 * Generates a consistent, hierarchical set of React Query cache keys for a
 * given resource. The hierarchy allows surgical cache invalidation:
 *
 *   `all`     — invalidates everything for this entity
 *   `lists()` — invalidates all list variants (useful after create/delete)
 *   `list(p)` — targets a specific page/filter combination
 *   `details()` — invalidates all detail views
 *   `detail(id)` — targets a single record
 *
 * @example
 * const agentKeys = createQueryKeys('agents')
 *
 * // In a mutation's onSuccess:
 * queryClient.invalidateQueries({ queryKey: agentKeys.lists() })
 * queryClient.setQueryData(agentKeys.detail(agent.id), agent)
 */
export function createQueryKeys(entity: string) {
  return {
    all: [entity] as const,
    lists: () => [entity, 'list'] as const,
    list: (params?: PaginationParams) => [entity, 'list', params] as const,
    details: () => [entity, 'detail'] as const,
    detail: (id: number) => [entity, 'detail', id] as const,
  }
}

export type QueryKeys = ReturnType<typeof createQueryKeys>
