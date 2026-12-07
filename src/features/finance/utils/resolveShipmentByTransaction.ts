import { shipmentService } from '@/features/transport/api/shipmentService'
import { getPaginatedItems } from '@/lib/normalizePagination'

export async function resolveShipmentIdByTransactionNumber(
  transactionNumber: string
): Promise<number | null> {
  const txn = transactionNumber.trim()
  if (!txn) return null
  const page = await shipmentService.getAll(
    { search: txn, per_page: 20, page: 1 },
    { skipGlobalErrorHandler: true }
  )
  const match = getPaginatedItems(page).find(
    (shipment) => shipment.transaction_number?.trim().toLowerCase() === txn.toLowerCase()
  )
  return match?.id ?? null
}
