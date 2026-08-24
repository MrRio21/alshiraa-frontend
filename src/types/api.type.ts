import type { ApiErrorBody } from './global.type'

export type { ApiEnvelope, ApiResponse, ApiErrorBody, ApiValidationErrors } from './global.type'

// ── Pagination ────────────────────────────────────────────────────────────────

/**
 * Query parameters accepted by every list endpoint.
 * All fields are optional — omit any you don't need.
 */
export interface PaginationParams {
  page?: number
  per_page?: number
  search?: string
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
  /**
   * Backend V5 list filter: `active` | `inactive` | `all`
   * (`all` / `inactive` typically require `mode.trash`).
   */
  status?: string
}

/** Single-resource success payload after envelope unwrap (= entity T). */
export type SingleResourceResponse<T> = T

/** Convenience alias for error responses. */
export type ApiErrorResponse = ApiErrorBody

/** Full pagination metadata returned by Laravel's paginator. */
export interface PaginatedMeta {
  current_page: number
  from: number | null
  last_page: number
  per_page: number
  to: number | null
  total: number
}

/** Laravel pagination cursor links. */
export interface PaginatedLinks {
  first: string | null
  last: string | null
  prev: string | null
  next: string | null
}

/**
 * Standard paginated list response AFTER Axios unwrap + `normalizePaginatedResponse`.
 *
 * Backend V5 sends: `{ success, data: { items, pagination }, ... }`
 * Normalized FE shape: `{ data: T[], meta, links }`
 */
export interface PaginatedResponse<T> {
  data: T[]
  meta: PaginatedMeta
  links: PaginatedLinks
}

// ── Base entity ───────────────────────────────────────────────────────────────

/**
 * Fields that the server manages on every persisted record.
 * Used as the constraint for generic CRUD utilities.
 */
export interface BaseEntity {
  id: number
  created_at: string
  updated_at: string
}

// ── Derived create / update helpers ──────────────────────────────────────────

/**
 * Strips server-managed fields from an entity to produce its create payload.
 *
 * @example
 * // Agent create payload is automatically: name, code, email, phone, ...
 * type CreateAgentInput = CreateInput<Agent>
 */
export type CreateInput<T extends BaseEntity> = Omit<T, keyof BaseEntity>

/**
 * Makes every user-supplied field optional for partial updates.
 *
 * @example
 * type UpdateAgentInput = UpdateInput<Agent>
 */
export type UpdateInput<T extends BaseEntity> = Partial<CreateInput<T>>
