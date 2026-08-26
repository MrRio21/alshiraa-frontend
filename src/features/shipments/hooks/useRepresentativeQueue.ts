import axios from 'axios'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { shipmentKeys } from '@/lib/query-keys'
import { shipmentService } from '../api/shipmentService'
import type { ShipmentListParams } from '../types/shipment.type'

export function useRepresentativeQueue(params?: ShipmentListParams) {
  const queryParams: ShipmentListParams = {
    representative_status: params?.representative_status === 'completed' ? 'completed' : 'pending',
    page: params?.page,
    per_page: params?.per_page ?? 15,
    search: params?.search,
    sort_by: params?.sort_by,
    sort_dir: params?.sort_dir,
  }

  return useQuery({
    queryKey: shipmentKeys.representativeList(queryParams),
    queryFn: () => shipmentService.getRepresentativeQueue(queryParams),
    placeholderData: keepPreviousData,
    refetchOnMount: 'always',
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}
