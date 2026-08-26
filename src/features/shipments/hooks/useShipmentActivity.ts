import axios from 'axios'
import { useInfiniteQuery } from '@tanstack/react-query'
import { shipmentKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { shipmentActivityService } from '../api/shipmentActivityService'

export const SHIPMENT_ACTIVITY_PERMISSION = 'shipment-activity.index'

export function useCanViewShipmentActivity() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const isClient = useAuthStore((state) => state.hasRole(['client']))
  return !isClient && hasPermission(SHIPMENT_ACTIVITY_PERMISSION)
}

export function useShipmentActivity(shipmentId: number | undefined, enabled = true) {
  const canView = useCanViewShipmentActivity()
  return useInfiniteQuery({
    queryKey: shipmentKeys.activity(shipmentId!, { infinite: true }),
    queryFn: ({ pageParam }) =>
      shipmentActivityService.list(shipmentId!, { page: pageParam, per_page: 15 }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const current = lastPage.meta.current_page
      const last = lastPage.meta.last_page
      return current < last ? current + 1 : undefined
    },
    enabled: Boolean(shipmentId) && shipmentId! > 0 && enabled && canView,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
