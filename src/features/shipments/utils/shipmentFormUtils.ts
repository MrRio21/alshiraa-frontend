import { ShipmentType, ShipmentWorkflowStatus } from '@/features/master-data/types'
import { resolveHijriDate } from '@/lib/hijriDateUtils'
import type { Shipment, Container } from '../types/shipment.type'
import type { ShipmentFormData, ContainerItemData } from '../schemas/shipment.schema'
import type { ShipmentPayload } from '../api/createShipment'

/** Reads workflow enum from API `status` (not the `shipment_status` lookup relation). */
export function resolveWorkflowStatus(
  shipment: Pick<Shipment, 'status' | 'shipment_status'>
): ShipmentWorkflowStatus {
  if (
    typeof shipment.status === 'number' &&
    shipment.status >= ShipmentWorkflowStatus.Draft &&
    shipment.status <= ShipmentWorkflowStatus.Cancelled
  ) {
    return shipment.status
  }

  if (typeof shipment.shipment_status === 'number') {
    return shipment.shipment_status
  }

  return ShipmentWorkflowStatus.Draft
}

export function emptyContainerItem(): ContainerItemData {
  return {
    container_number: '',
    goods_type: '',
    weight_kg: undefined,
    quantity: undefined,
    from_city: '',
    to_city: '',
    temperature: undefined,
    status: 0,
    vehicle_info: '',
    driver_id: undefined,
  }
}

export function containerToFormItem(container: Container): ContainerItemData {
  return {
    id: container.id,
    container_number: container.container_number,
    goods_type: container.goods_type ?? '',
    weight_kg: container.weight_kg ?? undefined,
    quantity: container.quantity ?? undefined,
    from_city: container.from_city ?? '',
    to_city: container.to_city ?? '',
    temperature: container.temperature ?? undefined,
    status: container.status,
    vehicle_info: container.vehicle_info ?? '',
    driver_id: container.driver_id ?? undefined,
  }
}

export function shipmentToFormValues(
  shipment: Shipment,
  containers?: Container[]
): ShipmentFormData {
  const count = shipment.containers_count ?? containers?.length ?? 1
  const containerItems =
    containers && containers.length > 0
      ? containers.map(containerToFormItem)
      : Array.from({ length: count }, () => emptyContainerItem())

  return {
    transaction_number: shipment.transaction_number ?? '',
    transaction_type: shipment.transaction_type,
    shipment_type: shipment.shipment_type ?? ShipmentType.SeaPort,
    cargo_type: shipment.cargo_type,
    transaction_date:
      shipment.transaction_date ?? new Date().toISOString().split('T')[0],
    transaction_date_hijri: resolveHijriDate(
      shipment.transaction_date_hijri,
      shipment.transaction_date
    ),
    port_of_loading_id: shipment.port_of_loading_id ?? 0,
    port_of_entry_id:
      shipment.port_of_entry_id ?? shipment.port_of_discharge_id ?? 0,
    terminal_id: shipment.terminal_id ?? undefined,
    bl_number: shipment.bl_number ?? '',
    bayan_number: shipment.bayan_number ?? '',
    bayan_date_gregorian: shipment.bayan_date_gregorian ?? undefined,
    bayan_date_hijri:
      resolveHijriDate(shipment.bayan_date_hijri, shipment.bayan_date_gregorian) || undefined,
    expected_arrival_date:
      shipment.expected_arrival_date ?? shipment.estimated_arrival ?? undefined,
    shipping_date: shipment.shipping_date ?? undefined,
    do_expiry_date: shipment.do_expiry_date ?? undefined,
    client_id: shipment.client_id,
    sub_client_id: shipment.sub_client_id ?? null,
    agent_id: shipment.agent_id ?? undefined,
    shipping_line_id: shipment.shipping_line_id ?? undefined,
    gross_weight: shipment.gross_weight ?? 0,
    volume_cbm: shipment.volume_cbm ?? 0,
    containers_count: count,
    package_count: shipment.package_count ?? 1,
    shipment_status_id:
      shipment.shipment_status_id ?? shipment.current_status?.id ?? undefined,
    shipment_status: resolveWorkflowStatus(shipment),
    clearance_status_id: shipment.clearance_status_id ?? undefined,
    vessel_status_id: shipment.vessel_status_id ?? undefined,
    customs_payment_status: shipment.customs_payment_status,
    free_days: shipment.free_days ?? undefined,
    notes: shipment.notes ?? undefined,
    assigned_to: shipment.assigned_to ?? undefined,
    containers: containerItems,
  }
}

export const createShipmentDefaults: ShipmentFormData = {
  transaction_type: 0,
  shipment_type: ShipmentType.SeaPort,
  cargo_type: 3,
  customs_payment_status: 0,
  shipment_status: ShipmentWorkflowStatus.Draft,
  transaction_date: new Date().toISOString().split('T')[0],
  transaction_date_hijri: '',
  transaction_number: '',
  port_of_loading_id: 0,
  port_of_entry_id: 0,
  bl_number: '',
  bayan_number: '',
  client_id: 0,
  sub_client_id: null,
  gross_weight: 0,
  volume_cbm: 0,
  containers_count: 1,
  package_count: 1,
  containers: [emptyContainerItem()],
}

export interface ShipmentPayloadOptions {
  isEdit?: boolean
  initialSubClientId?: number | null
}

export function stripContainersFromPayload(
  data: ShipmentFormData,
  options?: ShipmentPayloadOptions
): ShipmentPayload {
  const { containers, shipment_status, sub_client_id, ...rest } = data
  const payload: ShipmentPayload = {
    ...rest,
    shipment_status,
    status: shipment_status,
  }

  const normalizedSubClientId = sub_client_id ?? null

  if (!options?.isEdit) {
    payload.sub_client_id = normalizedSubClientId
    return payload
  }

  const initial = options.initialSubClientId ?? null
  if (normalizedSubClientId !== initial) {
    payload.sub_client_id = normalizedSubClientId
  }

  return payload
}
