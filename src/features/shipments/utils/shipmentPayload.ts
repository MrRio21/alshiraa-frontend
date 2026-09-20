import type { CreateShipmentInput, UpdateShipmentInput } from '../types/shipment.type'
import type { ShipmentFormInput } from '../schemas/shipment.schema'
import { usesContainers } from './shipmentWorkflow'
import { getValidContainers } from './containerSync'

function emptyToNull(value: string | null | undefined): string | null {
  if (value == null) return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function optionalId(value: number | null | undefined): number | null {
  if (value == null || value <= 0) return null
  return value
}

function assignIfPresent<T extends object, K extends keyof T>(
  target: T,
  key: K,
  value: T[K] | null | undefined
) {
  if (value == null) return
  if (typeof value === 'string' && value.trim() === '') return
  target[key] = value
}

const FORBIDDEN_OPERATION_WRITE_KEYS = [
  'bayan_number',
  'bayan_status',
  'bayan_date',
  'bayan_date_hijri',
  'current_stage',
  'current_assignee_id',
  'clearance_status_id',
  'vessel_status_id',
  'customs_payment_status',
  'do_expiry_date',
  'actual_arrival_at',
  'discharged_at',
  'shipment_status_id',
  'client_follow_up_user_id',
  'lifecycle_status',
  'containers',
  'delivery_detail',
  'transport_readiness',
  'client',
  'sub_client',
  'current_assignee',
] as const

function assertNoForbiddenKeys(payload: object) {
  for (const key of FORBIDDEN_OPERATION_WRITE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      throw new Error(`Operation write payload must not include ${key}`)
    }
  }
}

function buildOperationFields(data: ShipmentFormInput): UpdateShipmentInput {
  const blNumber = data.bl_number.trim()
  const payload: UpdateShipmentInput = {
    transaction_number: data.transaction_number.trim(),
    operation_type: data.operation_type,
    shipment_mode: data.shipment_mode,
    cargo_form: data.cargo_form,
    bl_number: blNumber,
  }

  assignIfPresent(payload, 'sub_client_id', optionalId(data.sub_client_id))
  assignIfPresent(payload, 'transaction_date', emptyToNull(data.transaction_date))
  assignIfPresent(payload, 'port_of_loading_id', optionalId(data.port_of_loading_id))
  assignIfPresent(payload, 'port_of_entry_id', optionalId(data.port_of_entry_id))
  assignIfPresent(payload, 'terminal_id', optionalId(data.terminal_id))
  assignIfPresent(payload, 'supplier_id', optionalId(data.supplier_id))
  assignIfPresent(payload, 'freight_forwarder_id', optionalId(data.freight_forwarder_id))
  assignIfPresent(payload, 'agent_id', optionalId(data.agent_id))
  assignIfPresent(payload, 'broker_id', optionalId(data.broker_id))
  assignIfPresent(payload, 'shipping_line_id', optionalId(data.shipping_line_id))
  assignIfPresent(payload, 'gross_weight', data.gross_weight)
  assignIfPresent(payload, 'net_weight', data.net_weight)
  assignIfPresent(payload, 'packages_count', data.packages_count)
  assignIfPresent(payload, 'volume_cbm', data.volume_cbm)
  assignIfPresent(payload, 'expected_arrival_date', emptyToNull(data.expected_arrival_date))
  assignIfPresent(payload, 'shipping_date', emptyToNull(data.shipping_date))
  if (data.cargo_form === 'bulk') {
    assignIfPresent(payload, 'secondary_bl_number', emptyToNull(data.secondary_bl_number))
  }

  if (data.containers_count != null) {
    payload.containers_count = data.containers_count
  } else if (usesContainers(data.cargo_form)) {
    payload.containers_count = getValidContainers(data.containers).length
  }

  assertNoForbiddenKeys(payload)
  return payload
}

/**
 * Operation-only Store payload.
 * Omits empty/null optional fields and never sends Bayan, stage, assignee, or workflow fields.
 */
export function toShipmentPayload(data: ShipmentFormInput): CreateShipmentInput {
  const payload = buildOperationFields(data)
  payload.client_id = data.client_id
  assignIfPresent(payload, 'operation_assignee_id', optionalId(data.operation_assignee_id))
  return payload as CreateShipmentInput
}

/**
 * Operation-only Update / reception-correction payload.
 * Omits `client_id` unless it changed (Backend rewrites client_follow_up_user_id when sent).
 */
export function toShipmentUpdatePayload(
  data: ShipmentFormInput,
  originalClientId: number,
  options: { canEditTransactionNumber?: boolean } = {}
): UpdateShipmentInput {
  const payload = buildOperationFields(data)
  if (!options.canEditTransactionNumber) {
    delete payload.transaction_number
  }
  if (data.client_id !== originalClientId) {
    payload.client_id = data.client_id
  }
  payload.secondary_bl_number =
    data.cargo_form === 'bulk' ? emptyToNull(data.secondary_bl_number) : null
  return payload
}
