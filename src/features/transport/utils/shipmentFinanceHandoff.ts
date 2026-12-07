import type { ShipmentStage } from '../types/shipment.type'

export const FINANCE_CLOSE_SHIPMENT_PERMISSION = 'shipment-stages.close'

/** Transport may hand the file to accounts from these operational stages. */
export function canHandToAccountsFromTransportStage(
  stage: ShipmentStage | string | null | undefined
): boolean {
  return stage === 'transport' || stage === 'yard'
}

/** Last trip is done: at least one live trip, and none still open. */
export function areAllActiveTripsCompleted(
  trips: Array<{ status?: string | null }> | null | undefined
): boolean {
  const active = (trips ?? []).filter((trip) => trip.status && trip.status !== 'cancelled')
  return active.length > 0 && active.every((trip) => trip.status === 'completed')
}

export function canHandShipmentToAccountsAfterTransport(options: {
  currentStage?: ShipmentStage | string | null
  orderStatus?: string | null
  trips?: Array<{ status?: string | null }> | null
  /** When true, ignore order status and require every live trip to be completed. */
  tripsKnown?: boolean
  transportFinished?: boolean
}): boolean {
  if (!canHandToAccountsFromTransportStage(options.currentStage)) return false
  if (options.tripsKnown) {
    if (areAllActiveTripsCompleted(options.trips)) return true
    if ((options.trips ?? []).length > 0) return false
  }
  if (options.orderStatus === 'completed' || options.transportFinished) return true
  return areAllActiveTripsCompleted(options.trips)
}

/** Operations handed the file to accounts; finance may invoice here. */
export function isIssuedToAccounts(stage: ShipmentStage | null | undefined): boolean {
  return stage === 'closure' || stage === 'closed' || stage === 'settled'
}

export function isFinanceClosed(stage: ShipmentStage | null | undefined): boolean {
  return stage === 'closed' || stage === 'settled'
}

export function canFinanceCloseStage(
  stage: ShipmentStage | null | undefined,
  hasClosePermission: boolean
): boolean {
  return stage === 'closure' && hasClosePermission
}
