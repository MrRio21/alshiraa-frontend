import { useQuery } from '@tanstack/react-query'
import { axiosInstance } from '@/lib/axios'
import type { Shipment } from '@/features/shipments/types/shipment.type'

export interface DashboardStats {
  active_shipments: number
  total_clients: number
  total_containers: number
  pending_clearance: number
  delivered_shipments?: number
  available_drivers?: number
  monthly_revenue?: number
  recent_shipments?: Shipment[]
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: async (): Promise<DashboardStats> => {
      const response = await axiosInstance.get<DashboardStats>('/dashboard/stats')
      return response.data
    },
    staleTime: 1000 * 60 * 2,
  })
}
