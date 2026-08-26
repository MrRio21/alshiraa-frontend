import { useQuery } from '@tanstack/react-query'
import { getShipments } from '../api/getShipments'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { shipmentKeys } from '@/lib/query-keys'

const TRANSACTION_PREFIX = 'CLC'
const TRANSACTION_START = 8001
const CLC_NUMBER_PATTERN = /^CLC(\d+)$/i

function parseClcSequence(lastTransactionNumber: string | null | undefined): number | null {
  if (!lastTransactionNumber) return null
  const match = lastTransactionNumber.trim().match(CLC_NUMBER_PATTERN)
  if (!match) return null
  const num = Number.parseInt(match[1], 10)
  return Number.isFinite(num) ? num : null
}

function generateNextNumber(lastTransactionNumber: string | null | undefined): string {
  const lastNum = parseClcSequence(lastTransactionNumber)
  const nextNum = lastNum == null ? TRANSACTION_START : Math.max(lastNum + 1, TRANSACTION_START)
  return `${TRANSACTION_PREFIX}${nextNum}`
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
