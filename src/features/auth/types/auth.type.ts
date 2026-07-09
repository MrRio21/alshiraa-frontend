/** A Spatie permission role as returned by GET /auth/me */
export interface SpatieRole {
  id: number
  name: string
}

/**
 * Full user profile returned by GET /auth/me.
 * This is the single source of truth for the authenticated user.
 */
export interface AuthUser {
  id: number
  name: string
  email: string
  status_label: string
  roles: SpatieRole[]
  permissions: string[]
}

/**
 * Shape of `data` inside the login endpoint envelope.
 * Login returns minimal user info — roles/permissions are fetched via /me.
 */
export interface LoginData {
  token: string
  token_type: string
  user: {
    id: number
    name: string
    email: string
  }
}
