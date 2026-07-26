/** Role object as returned by user/role admin endpoints (not stored in auth store). */
export interface SpatieRole {
  id: number
  name: string
}

/**
 * Normalized authenticated user — single source of truth for auth store and guards.
 * Populated from `GET /auth/me` (roles + effective permission names).
 */
export interface AuthUser {
  id: number
  name: string
  email: string
  status: 0 | 1
  status_label: string
  /** Assigned role names (strings only — never role objects in the store). */
  roles: string[]
  /** Effective permission names from `/auth/me` (never permission objects). */
  permissions: string[]
}

/**
 * Shape of `data` inside the login endpoint envelope.
 * Login may return minimal user info — roles/permissions are fetched via `/auth/me`.
 */
export interface LoginData {
  token: string
  token_type: string
  user: {
    id: number
    name: string
    email: string
    status?: 0 | 1
    status_label?: string
  }
}

/** Raw `/auth/me` or login user payload before normalization. */
export type RawAuthUserPayload = Record<string, unknown>
