import { useQuery } from '@tanstack/react-query'
import { getShipments } from '../api/getShipments'
import { shipmentService } from '../api/shipmentService'
import { paymentRequestService } from '@/features/finance/api/paymentRequestService'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { shipmentKeys } from '@/lib/query-keys'
import {
  generateNextTransactionNumber,
  latestClcNumber,
} from '../utils/transactionNumber'
import type { MyShipmentBucket } from '../types/shipment.type'

export { generateNextTransactionNumber } from '../utils/transactionNumber'

const MY_SHIPMENT_BUCKETS: MyShipmentBucket[] = ['completed', 'transport', 'active']

async function readLatestTransactionNumber(): Promise<string | null> {
  try {
    const response = await getShipments(
      { sort_by: 'id', sort_dir: 'desc', per_page: 1 },
      { skipGlobalErrorHandler: true }
    )
    const last = getPaginatedItems(response)[0]?.transaction_number
    if (last) return last
  } catch {
    // List can fail while other endpoints still return a last CLC number.
  }

  const fromMyQueue: string[] = []
  for (const bucket of MY_SHIPMENT_BUCKETS) {
    try {
      const response = await shipmentService.getMyShipments(
        {
          bucket,
          sort_by: 'id',
          sort_dir: 'desc',
          per_page: 1,
        },
        { skipGlobalErrorHandler: true }
      )
      const last = getPaginatedItems(response)[0]?.transaction_number
      if (last) fromMyQueue.push(last)
    } catch {
      // Keep looking through other sources.
    }
  }
  const myLatest = latestClcNumber(fromMyQueue)
  if (myLatest) return myLatest

  try {
    const payments = await paymentRequestService.list(
      { per_page: 50 },
      { skipGlobalErrorHandler: true }
    )
    return latestClcNumber(
      getPaginatedItems(payments).map((item) => item.transaction_number)
    )
  } catch {
    return null
  }
}

export function useLatestShipmentNumber(enabled = true) {
  return useQuery({
    queryKey: [...shipmentKeys.lists(), 'latest-number'] as const,
    queryFn: async () => {
      const lastNumber = await readLatestTransactionNumber()
      return generateNextTransactionNumber(lastNumber)
    },
    enabled,
    staleTime: 0,
    placeholderData: generateNextTransactionNumber(null),
    retry: false,
  })
}
