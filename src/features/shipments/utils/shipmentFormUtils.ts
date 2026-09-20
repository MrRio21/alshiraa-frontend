import type { Shipment, ShipmentContainerStatus } from '../types/shipment.type'
import type { ShipmentFormInput } from '../schemas/shipment.schema'
import { expectedArrivalDate } from './shipmentWorkflow'
import { generateNextTransactionNumber } from './transactionNumber'

export const MAX_WIZARD_CONTAINER_CARDS = 50

export function resolveWorkflowStatus(_shipment: Partial<Shipment>): string {
  return _shipment.current_stage ?? 'operation'
}

export function emptyContainerItem() {
  return {
    container_number: '',
    container_size: '',
    container_type: '',
    seal_number: '',
    gross_weight: null as number | null,
    current_status: 'registered' as const,
    notes: '',
  }
}

export function resizeContainerCards(
  current: ShipmentFormInput['containers'] | undefined,
  count: number | null | undefined
) {
  const safeCount = Math.max(
    0,
    Math.min(MAX_WIZARD_CONTAINER_CARDS, Math.floor(Number(count) || 0))
  )
  const list = current ?? []
  if (list.length === safeCount) return list
  if (list.length < safeCount) {
    return [
      ...list,
      ...Array.from({ length: safeCount - list.length }, () => emptyContainerItem()),
    ]
  }
  return list.slice(0, safeCount)
}

export function createShipmentDefaults(): ShipmentFormInput {
  return {
    transaction_number: generateNextTransactionNumber(null),
    client_id: 0,
    sub_client_id: null,
    operation_type: 'import',
    shipment_mode: 'sea',
    cargo_form: 'container',
    bl_number: '',
    secondary_bl_number: '',
    transaction_date: new Date().toISOString().slice(0, 10),
    port_of_loading_id: null,
    port_of_entry_id: null,
    terminal_id: null,
    supplier_id: null,
    freight_forwarder_id: null,
    agent_id: null,
    broker_id: null,
    operation_assignee_id: null,
    shipping_line_id: null,
    gross_weight: null,
    net_weight: null,
    packages_count: null,
    containers_count: 0,
    volume_cbm: null,
    expected_arrival_date: '',
    shipping_date: '',
    containers: [],
  }
}

function numOrNull(value: number | string | null | undefined): number | null {
  if (value == null || value === '') return null
  const n = typeof value === 'string' ? Number(value) : value
  return Number.isNaN(n) ? null : n
}

export function shipmentToFormValues(shipment: Shipment): ShipmentFormInput {
  const containers =
    shipment.containers?.map((c) => ({
      id: c.id,
      container_number: c.container_number,
      container_size: c.container_size ?? '',
      container_type: c.container_type ?? '',
      seal_number: c.seal_number ?? '',
      gross_weight: numOrNull(c.gross_weight),
      current_status: (c.current_status as ShipmentContainerStatus) || 'registered',
      notes: c.notes ?? '',
    })) ?? []

  return {
    ...createShipmentDefaults(),
    transaction_number: shipment.transaction_number,
    client_id: shipment.client_id,
    sub_client_id: shipment.sub_client_id,
    operation_type: shipment.operation_type,
    shipment_mode: shipment.shipment_mode,
    cargo_form: shipment.cargo_form,
    bl_number: shipment.bl_number ?? '',
    secondary_bl_number: shipment.secondary_bl_number ?? '',
    transaction_date: shipment.transaction_date ?? '',
    port_of_loading_id: shipment.port_of_loading_id,
    port_of_entry_id: shipment.port_of_entry_id,
    terminal_id: shipment.terminal_id,
    supplier_id: shipment.supplier_id,
    freight_forwarder_id: shipment.freight_forwarder_id,
    agent_id: shipment.agent_id ?? null,
    broker_id: shipment.broker_id ?? null,
    shipping_line_id: shipment.shipping_line_id,
    gross_weight: numOrNull(shipment.gross_weight),
    net_weight: numOrNull(shipment.net_weight),
    packages_count: shipment.packages_count,
    containers_count: shipment.containers_count ?? containers.length,
    volume_cbm: numOrNull(shipment.volume_cbm),
    expected_arrival_date: expectedArrivalDate(shipment)?.slice(0, 10) ?? '',
    shipping_date: shipment.shipping_date ?? '',
    containers,
  }
}

export function stripContainersFromPayload<T extends Record<string, unknown>>(data: T) {
  const { containers: _containers, ...rest } = data as T & { containers?: unknown }
  return rest
}
