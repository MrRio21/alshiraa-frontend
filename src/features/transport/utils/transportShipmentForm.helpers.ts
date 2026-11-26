import {
  blankToNull,
  type CreateTransportShipmentValues,
  type TransportShipmentHeaderValues,
} from '../schemas/transportShipment.schema'
import type { CreateTransportShipmentPayload } from '../types/transportShipment.type'
import type { TransportWorkQueueContainer, TransportWorkQueueItem } from '../types/transportWorkQueue.type'

/** Containers and their return date are sent for container cargo only. */
export function toCreatePayload(values: CreateTransportShipmentValues): CreateTransportShipmentPayload {
  const { containers, return_due_date, ...header } = values
  if (values.cargo_form !== 'container') {
    return blankToNull(header) as CreateTransportShipmentPayload
  }
  return {
    ...blankToNull({ ...header, return_due_date }),
    containers: containers.map((container) => blankToNull(container)),
  } as CreateTransportShipmentPayload
}

/** `return_due_at` is stored as midnight; the calendar date is its first 10 chars. */
export function toDateInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : ''
}

/** The shared date when every container has the same one, otherwise ''. */
export function commonReturnDate(containers: Pick<TransportWorkQueueContainer, 'return_due_at'>[]): string {
  const dates = new Set(containers.map((container) => toDateInput(container.return_due_at)))
  return dates.size === 1 ? [...dates][0] : ''
}

/** ISO timestamp → value for <input type="datetime-local"> in local time. */
export function toDateTimeLocal(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function toHeaderValues(item: TransportWorkQueueItem): TransportShipmentHeaderValues {
  return {
    client_id: item.client?.id as number,
    sub_client_id: item.sub_client?.id ?? null,
    client_reference_number: item.client_reference_number ?? '',
    bayan_number: item.bayan_number ?? '',
    bl_number: item.bl_number ?? '',
    operation_type: (item.operation_type ?? 'import') as TransportShipmentHeaderValues['operation_type'],
    shipment_mode: (item.shipment_mode ?? '') as TransportShipmentHeaderValues['shipment_mode'],
    cargo_form: (item.cargo_form ?? '') as TransportShipmentHeaderValues['cargo_form'],
    shipping_line_id: item.shipping_line_id ?? null,
    port_of_entry_id: item.port_of_entry_id ?? null,
    notes: item.notes ?? '',
    cargo_description: item.cargo.cargo_description ?? '',
    packages_count: item.cargo.packages_count != null ? String(item.cargo.packages_count) : '',
    // Stored as decimal(14,3): show 24000.5 rather than 24000.500.
    gross_weight: item.cargo.gross_weight != null ? String(Number(item.cargo.gross_weight)) : '',
    pickup_city_id: item.delivery.pickup_city_id as number,
    pickup_location_url: item.delivery.pickup_location_url ?? '',
    delivery_city_id: item.delivery.delivery_city_id as number,
    location_url: item.delivery.location_url ?? '',
    recipient_name: item.delivery.recipient_name ?? '',
    recipient_phone: item.delivery.recipient_phone ?? '',
    requested_delivery_at: toDateTimeLocal(item.delivery.requested_delivery_at),
    delivery_notes: item.delivery.delivery_notes ?? '',
  }
}
