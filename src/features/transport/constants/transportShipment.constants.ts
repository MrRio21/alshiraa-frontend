/**
 * Roles allowed to correct the generated operation number (GST0001).
 * Must match UpdateTransportShipmentRequest::TRANSACTION_NUMBER_EDITOR_ROLES.
 */
export const TRANSACTION_NUMBER_EDITOR_ROLES = ['manager', 'admin', 'super-admin', 'developer']

/** Pickup place of a shipment / container — App\Enums\PickupPlaceType. */
export const PICKUP_PLACE_TYPE_LABELS: Record<'port' | 'yard' | 'city', string> = {
  port: 'ميناء',
  yard: 'ساحة',
  city: 'مدينة',
}

/** Fixed container lists — must match backend App\Enums\ContainerSize / ContainerType. */

export const CONTAINER_SIZES = ['20', '40', '40HC', '45'] as const
export type ContainerSize = (typeof CONTAINER_SIZES)[number]

export const CONTAINER_SIZE_LABELS: Record<ContainerSize, string> = {
  '20': "20'",
  '40': "40'",
  '40HC': "40' HC",
  '45': "45'",
}

export const CONTAINER_TYPES = ['dry', 'reefer', 'open_top', 'flat_rack', 'tank'] as const
export type ContainerType = (typeof CONTAINER_TYPES)[number]

export const CONTAINER_TYPE_LABELS: Record<ContainerType, string> = {
  dry: 'جاف (Dry)',
  reefer: 'مبرد (Reefer)',
  open_top: 'مفتوح السقف (Open Top)',
  flat_rack: 'مسطح (Flat Rack)',
  tank: 'صهريج (Tank)',
}

export function containerSizeLabel(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  return CONTAINER_SIZE_LABELS[String(value) as ContainerSize] ?? String(value)
}

export function containerTypeLabel(value: string | null | undefined): string {
  if (!value) return '—'
  return CONTAINER_TYPE_LABELS[value as ContainerType] ?? value
}
