import axios from 'axios'
import { getValidationErrors, isRequestTimeoutError } from '@/lib/axios'
import type { Shipment } from '../types/shipment.type'

export function matchShipmentByTransactionNumber(
  shipments: Array<Pick<Shipment, 'id' | 'transaction_number'>>,
  transactionNumber: string
): (typeof shipments)[number] | undefined {
  const needle = transactionNumber.trim().toLowerCase()
  if (!needle) return undefined
  return shipments.find((item) => item.transaction_number.trim().toLowerCase() === needle)
}

export function shouldAttemptCreateRecovery(error: unknown): boolean {
  if (isRequestTimeoutError(error)) return true
  if (getValidationErrors(error)?.transaction_number?.length) return true
  return axios.isAxiosError(error) && error.response?.status === 409
}

/**
 * After a timed-out or duplicate POST /shipments, look up the row the server may
 * already have committed so the wizard can continue instead of creating a second shipment.
 */
export async function recoverCreatedShipment(
  transactionNumber: string,
  find: (search: string) => Promise<Shipment[]>,
  options?: {
    attempts?: number
    delayMs?: number
    sleep?: (ms: number) => Promise<void>
  }
): Promise<Shipment | null> {
  const needle = transactionNumber.trim()
  if (!needle) return null

  const attempts = Math.max(1, options?.attempts ?? 3)
  const delayMs = options?.delayMs ?? 2_000
  const sleep = options?.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)))

  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await sleep(delayMs)
    try {
      const match = matchShipmentByTransactionNumber(await find(needle), needle)
      if (match) return match as Shipment
    } catch {
      // Create may still be committing; keep polling.
    }
  }

  return null
}
