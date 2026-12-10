import { useAuthStore } from '@/store/authStore'
import { PRICES_VIEW } from '@/features/accounting/constants/permissions'

/** Prices and costs are shown / set only with `prices.view`. */
export function useCanSeePrices(): boolean {
  return useAuthStore((state) => state.hasPermission(PRICES_VIEW))
}
