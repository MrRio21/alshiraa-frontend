import type { AuthUser } from '@/features/auth/types/auth.type'
import { SUPER_ROLES } from '@/store/authStore'

/** Permission gate for the "سعر التخليص من العقد" section on the shipment detail page. */
export const CONTRACT_PRICE_VIEW_PERMISSION = 'shipment-contract-prices.view'

/** Roles allowed to see the section once they also hold the permission above. */
const CONTRACT_PRICE_VIEW_ROLES = ['accounts', 'admin'] as const

function hasSuperRole(roles: string[]): boolean {
  return roles.some((role) => (SUPER_ROLES as readonly string[]).includes(role))
}

/**
 * Visibility rule for `ApplyContractPriceCard` (شريط "سعر التخليص من العقد"):
 * - developer / super-admin always see it (global bypass, matches the rest of the app).
 * - accounts / admin see it only if they also hold `shipment-contract-prices.view`.
 * - every other role (representative, transport, entry, ...) never sees it.
 */
export function canViewContractPriceSection(
  user: AuthUser | null | undefined,
  hasPermission: (permission: string) => boolean
): boolean {
  if (!user?.roles?.length) return false
  if (hasSuperRole(user.roles)) return true
  const hasAllowedRole = user.roles.some((role) =>
    (CONTRACT_PRICE_VIEW_ROLES as readonly string[]).includes(role)
  )
  return hasAllowedRole && hasPermission(CONTRACT_PRICE_VIEW_PERMISSION)
}
