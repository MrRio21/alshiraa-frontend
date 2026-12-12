import type { TransportEmptyReturnState } from './transportTripContainer.type'
import type { TransportMovementExecutionInput } from './transportTrip.type'

/** Empties page tabs — decided on the server. `returning` also holds empties waiting in our yard. */
export type TransportEmptyReturnTab = 'pending' | 'returning' | 'awaiting_proof' | 'returned'

export type TransportEmptyReturnCounts = Record<TransportEmptyReturnTab | 'overdue', number>

/** GET /transport/empty-returns — one delivered container per row. */
export interface TransportEmptyReturnRow extends TransportEmptyReturnState {
  id: number
  container_number: string
  container_size?: string | null
  container_type?: string | null
  shipment?: {
    id: number
    transaction_number?: string | null
    client_reference_number?: string | null
    bl_number?: string | null
  } | null
  client?: { id: number; code?: string | null; name?: string | null } | null
  transport_order?: { id: number; order_number?: string | null } | null
  delivery_trip?: {
    id: number
    trip_number: string
    execution_type?: string | null
    driver?: { id: number; name?: string | null } | null
    vehicle?: { id: number; plate_number?: string | null } | null
    carrier?: { id: number; name?: string | null } | null
  } | null
}

export interface TransportEmptyReturnListParams {
  tab: TransportEmptyReturnTab
  page?: number
  per_page?: number
  search?: string
  client_id?: number
  overdue?: boolean
}

/**
 * POST /transport/empty-returns/{container}/confirm — handed back without a
 * trip of ours (the client does not pay for the move). Who moved it and where
 * is logged for the record only.
 */
export interface ConfirmTransportEmptyReturnPayload {
  returned_on: string
  notes?: string | null
  proof_file?: File | null
  from_place_id?: number | null
  to_place_id?: number | null
  vehicle_id?: number | null
  driver_id?: number | null
  carrier_id?: number | null
}

export interface UpdateTransportEmptyReturnPayload {
  returned_on?: string
  notes?: string | null
}

export type TransportEmptyLegDestination = 'empty_return' | 'company_yard'

/** POST /transport/empty-returns/{container}/trips */
export interface CreateTransportEmptyReturnTripPayload {
  destination_type: TransportEmptyLegDestination
  company_yard_id?: number | null
  /** Required for empty_return: where the empty is handed back. */
  delivery_place_id?: number | null
  /** Required for a yard: why the empty is not handed back straight away. */
  yard_reason?: string | null
  /** The delivery's own driver and vehicle (straight back after unloading). */
  same_fleet?: boolean
  execution_type?: TransportMovementExecutionInput
  driver_id?: number | null
  vehicle_id?: number | null
  carrier_id?: number | null
  start_now?: boolean
  notes?: string | null
}

/** Accepted proof files: the line's email (.eml / .msg), a PDF or a photo. */
export const EMPTY_RETURN_PROOF_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.gif,.eml,.msg'
