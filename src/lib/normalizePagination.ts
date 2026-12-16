import type { PaginatedLinks, PaginatedMeta, PaginatedResponse } from '@/types/api.type'

/** Laravel may nest pagination in `meta` or expose fields at the top level after envelope unwrap. */
export type LaravelPaginatedPayload<T> = PaginatedResponse<T> & Partial<PaginatedMeta>

/** Shape returned by ApiResponse::paginated() after envelope unwrap. */
interface ItemsPaginationPayload<T> {
  items?: T[] | { data?: T[] }
  pagination?: Partial<PaginatedMeta>
}

const EMPTY_LINKS: PaginatedLinks = {
  first: null,
  last: null,
  prev: null,
  next: null,
}

function buildMeta(
  pagination: Partial<PaginatedMeta> | undefined,
  itemsLength: number
): PaginatedMeta {
  return {
    current_page: pagination?.current_page ?? 1,
    from: pagination?.from ?? (itemsLength > 0 ? 1 : null),
    last_page: pagination?.last_page ?? 1,
    per_page: pagination?.per_page ?? 10,
    to: pagination?.to ?? (itemsLength > 0 ? itemsLength : null),
    total: pagination?.total ?? itemsLength,
  }
}

/** Extract rows from ApiResponse::paginated `items` (array or ResourceCollection wrapper). */
function extractItems<T>(items: ItemsPaginationPayload<T>['items']): T[] {
  if (Array.isArray(items)) return items
  if (items && typeof items === 'object' && Array.isArray(items.data)) {
    return items.data
  }
  return []
}

/**
 * Normalizes Laravel paginated payloads into the standard `{ data, meta, links }` shape
 * consumed by list pages and table components.
 *
 * Supports:
 * - ApiResponse::paginated → `{ items, pagination }`
 * - Standard Laravel → `{ data, meta, links }`
 * - Flat paginator fields → `{ data, current_page, total, ... }`
 * - Plain array (non-paginated fallback)
 */
export function normalizePaginatedResponse<T>(
  raw: LaravelPaginatedPayload<T> | T[] | ItemsPaginationPayload<T> | null | undefined
): PaginatedResponse<T> {
  if (raw == null) {
    return {
      data: [],
      meta: buildMeta(undefined, 0),
      links: EMPTY_LINKS,
    }
  }

  if (Array.isArray(raw)) {
    return {
      data: raw,
      meta: buildMeta(undefined, raw.length),
      links: EMPTY_LINKS,
    }
  }

  // Nested payload after partial envelope unwrap: { data: { items, pagination } }
  if (
    raw &&
    typeof raw === 'object' &&
    'data' in raw &&
    raw.data &&
    typeof raw.data === 'object' &&
    !Array.isArray(raw.data)
  ) {
    const nested = raw.data as ItemsPaginationPayload<T> & LaravelPaginatedPayload<T>
    if ('items' in nested || 'pagination' in nested || Array.isArray(nested.data)) {
      return normalizePaginatedResponse(nested)
    }
  }

  // ApiResponse::paginated — { items: [...], pagination: { total, current_page, ... } }
  if (raw && typeof raw === 'object' && 'items' in raw) {
    const payload = raw as ItemsPaginationPayload<T>
    const items = extractItems(payload.items)
    return {
      data: items,
      meta: buildMeta(payload.pagination, items.length),
      links: EMPTY_LINKS,
    }
  }

  const legacy = raw as LaravelPaginatedPayload<T>
  const items = Array.isArray(legacy.data) ? legacy.data : []

  if (legacy.meta) {
    return {
      data: items,
      meta: legacy.meta,
      links: legacy.links ?? EMPTY_LINKS,
    }
  }

  return {
    data: items,
    meta: buildMeta(legacy, items.length),
    links: legacy.links ?? EMPTY_LINKS,
  }
}

/** Safely extract list rows from a paginated query result. */
export function getPaginatedItems<T>(data?: PaginatedResponse<T> | null): T[] {
  return data?.data ?? []
}

/** Safely extract total page count from a paginated query result. */
export function getPageCount(data?: PaginatedResponse<unknown> | null): number {
  return data?.meta?.last_page ?? 1
}

/** Safely extract current page from a paginated query result. */
export function getCurrentPage(data?: PaginatedResponse<unknown> | null): number {
  return data?.meta?.current_page ?? 1
}

/** Safely extract total record count from a paginated query result. */
export function getTotalCount(data?: PaginatedResponse<unknown> | null): number {
  return data?.meta?.total ?? 0
}

/**
 * Extract list rows from any Laravel list/paginated payload (nested resources, etc.).
 * Use for endpoints that return a collection but are not wired through createCrudService.
 */
export function normalizeListResponse<T>(
  raw: LaravelPaginatedPayload<T> | T[] | ItemsPaginationPayload<T> | null | undefined
): T[] {
  return normalizePaginatedResponse(raw).data
}

/** The `summary` ApiResponse::paginated puts beside items (sometimes still nested under data), or null. */
export function extractListSummary<S>(raw: unknown): S | null {
  const payload = raw as { summary?: S; data?: { summary?: S } } | null | undefined
  return payload?.summary ?? payload?.data?.summary ?? null
}
