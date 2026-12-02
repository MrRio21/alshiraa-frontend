import {
  blankToNull,
  type CreateTransportShipmentValues,
  type TransportShipmentContainerValues,
  type TransportShipmentHeaderValues,
} from '../schemas/transportShipment.schema'
import type {
  CreateTransportShipmentPayload,
  TransportShipmentContainerInput,
} from '../types/transportShipment.type'
import type { TransportWorkQueueContainer, TransportWorkQueueItem } from '../types/transportWorkQueue.type'

/**
 * A shipment port is the pickup (its city comes from the port). Without a
 * port only the chosen place is kept: the yard or the city.
 */
export function normalizePickup<T extends TransportShipmentHeaderValues>(header: T): T {
  if (header.port_of_entry_id) {
    return { ...header, pickup_place_type: 'port', pickup_yard_id: null, pickup_city_id: null }
  }
  const type = header.pickup_place_type === 'yard' ? 'yard' : 'city'
  return {
    ...header,
    pickup_place_type: type,
    pickup_yard_id: type === 'yard' ? header.pickup_yard_id : null,
    pickup_city_id: type === 'city' ? header.pickup_city_id : null,
  }
}

const filledValue = (value: unknown) =>
  value !== null && value !== undefined && !(typeof value === 'string' && value.trim() === '')

/** Only the filled fields of a side are sent; none filled → it follows the shipment. */
function pickFilled(source: Record<string, unknown>, keys: readonly string[]): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const key of keys) {
    const value = source[key]
    if (filledValue(value)) result[key] = typeof value === 'string' ? value.trim() : value
  }
  return result
}

const CONTAINER_PICKUP_KEYS = ['pickup_place_type', 'pickup_yard_id', 'pickup_city_id', 'pickup_location_url'] as const
const CONTAINER_DELIVERY_KEYS = ['delivery_city_id', 'location_url', 'recipient_name', 'recipient_phone'] as const

/** One container row → API container (own places only when switched on). */
export function toContainerPayload(
  container: TransportShipmentContainerValues,
  shipmentHasPort: boolean
): TransportShipmentContainerInput {
  const {
    own_pickup,
    own_delivery,
    pickup_place_type,
    pickup_yard_id,
    pickup_city_id,
    pickup_location_url,
    delivery_city_id,
    location_url,
    recipient_name,
    recipient_phone,
    ...base
  } = container

  const payload = blankToNull(base) as TransportShipmentContainerInput

  if (own_pickup && !shipmentHasPort) {
    const pickup = pickFilled(
      {
        pickup_place_type,
        pickup_yard_id: pickup_place_type === 'yard' ? pickup_yard_id : null,
        pickup_city_id: pickup_place_type === 'city' ? pickup_city_id : null,
        pickup_location_url,
      },
      CONTAINER_PICKUP_KEYS
    )
    if (Object.keys(pickup).length > 0) Object.assign(payload, pickup)
  }

  if (own_delivery) {
    const delivery = pickFilled(
      { delivery_city_id, location_url, recipient_name, recipient_phone },
      CONTAINER_DELIVERY_KEYS
    )
    if (Object.keys(delivery).length > 0) Object.assign(payload, delivery)
  }

  return payload
}

/** Containers and their return date are sent for container cargo only. */
export function toCreatePayload(values: CreateTransportShipmentValues): CreateTransportShipmentPayload {
  const { containers, return_due_date, ...rawHeader } = values
  const header = normalizePickup(rawHeader)
  if (values.cargo_form !== 'container') {
    return blankToNull(header) as CreateTransportShipmentPayload
  }
  const hasPort = !!header.port_of_entry_id
  return {
    ...blankToNull({ ...header, return_due_date }),
    containers: containers.map((container) => toContainerPayload(container, hasPort)),
  } as CreateTransportShipmentPayload
}

/** Container number as the backend stores it — used to match created rows. */
export function normalizeContainerNumber(value: string | null | undefined): string {
  return (value ?? '').trim().toUpperCase()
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
    priority: item.priority ?? 0,
    notes: item.notes ?? '',
    cargo_description: item.cargo.cargo_description ?? '',
    packages_count: item.cargo.packages_count != null ? String(item.cargo.packages_count) : '',
    // Stored as decimal(14,3): show 24000.5 rather than 24000.500.
    gross_weight: item.cargo.gross_weight != null ? String(Number(item.cargo.gross_weight)) : '',
    // The port itself is the shipment's port field; the chips only hold yard / city.
    pickup_place_type: item.delivery.pickup_place_type === 'yard' ? 'yard' : 'city',
    pickup_yard_id: item.delivery.pickup_yard_id ?? null,
    pickup_city_id: item.delivery.pickup_city_id ?? null,
    pickup_location_url: item.delivery.pickup_location_url ?? '',
    delivery_city_id: item.delivery.delivery_city_id as number,
    location_url: item.delivery.location_url ?? '',
    recipient_name: item.delivery.recipient_name ?? '',
    recipient_phone: item.delivery.recipient_phone ?? '',
    requested_delivery_at: toDateTimeLocal(item.delivery.requested_delivery_at),
    delivery_notes: item.delivery.delivery_notes ?? '',
  }
}
