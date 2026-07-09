import { useQuery } from '@tanstack/react-query'
import { getShipments } from '../api/getShipments'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { shipmentKeys } from '@/lib/query-keys'

function generateNextNumber(lastTransactionNumber: string | null | undefined): string {
  const currentYear = new Date().getFullYear()

  if (!lastTransactionNumber) {
    return `TXN-${currentYear}-001`
  }

  const match = lastTransactionNumber.match(/TXN-(\d{4})-(\d{3})/)
  if (!match) {
    return `TXN-${currentYear}-001`
  }

  const [, yearStr, numStr] = match
  const year = parseInt(yearStr, 10)
  const num = parseInt(numStr, 10)

  if (year !== currentYear) {
    return `TXN-${currentYear}-001`
  }

  const nextNum = num + 1
  return `TXN-${currentYear}-${String(nextNum).padStart(3, '0')}`
}

export function useLatestShipmentNumber(enabled = true) {
  return useQuery({
    queryKey: [...shipmentKeys.lists(), 'latest-number'] as const,
    queryFn: async () => {
      const response = await getShipments({
        sort_by: 'id',
        sort_dir: 'desc',
        per_page: 1,
      })
      const items = getPaginatedItems(response)
      const lastShipment = items[0]
      return generateNextNumber(lastShipment?.transaction_number)
    },
    enabled,
    staleTime: 0,
  })
}
