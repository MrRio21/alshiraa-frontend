import type { YardCargoType } from '@/features/yards/types/yardMap.type'
import type { YardEntryFormInput } from '../schemas/yardEntry.schema'
import type { YardEntry, YardEntryType } from '../types/yardEntry.type'
import { termsPayload, type PricingMode, type StorageTerms } from './storageTerms'
import { emptyToNull, localInputToIso } from './yardStay'

// What the single entry form and the batch form have in common.

/** Asked for parcels only. */
const PARCEL_FIELDS: (keyof YardEntryFormInput)[] = ['volume_cbm', 'packages_count', 'seal_number']

/** The fields of each extra group: to mark the filled ones, and to open the one with an error. */
const EXTRA_FIELDS = {
  cargo: ['item_description', 'goods_description', 'weight_kg', 'volume_cbm', 'packages_count', 'seal_number', 'is_hazardous', 'is_refrigerated', 'needs_special_handling'],
  links: ['shipment_id', 'shipment_container_id', 'transport_order_id', 'entry_reference_number', 'external_reference', 'external_customer_name'],
  driver: ['driver_name', 'driver_phone', 'driver_id_number', 'vehicle_plate', 'transport_notice_number'],
  inspection: ['condition_status', 'condition_on_entry', 'inspection_notes'],
  notes: ['notes', 'special_instructions'],
} satisfies Record<string, (keyof YardEntryFormInput)[]>

export type ExtraId = keyof typeof EXTRA_FIELDS

export function isExtraFilled(id: ExtraId, values: YardEntryFormInput): boolean {
  return EXTRA_FIELDS[id].some(
    (field) => Boolean(values[field]) && !(values.cargo_type === 'parcels' ? field === 'item_description' : PARCEL_FIELDS.includes(field))
  )
}

/** The extra group a field is in; null when it is in the main part of the form. */
export function extraOf(field: string, cargoType: YardCargoType | null): string | null {
  if (field === 'item_description' && cargoType === 'parcels') return null
  return Object.entries(EXTRA_FIELDS).find(([, fields]) => (fields as string[]).includes(field))?.[0] ?? null
}

/**
 * Whose cargo it is: a registered client, or an unregistered person (usually the
 * driver who brought it), saved as the external customer and the driver at once.
 */
export function ownerTypeOf(entry: Pick<YardEntry, 'client_id' | 'external_customer_name' | 'driver_name' | 'is_walk_in'>): 'client' | 'person' {
  if (entry.is_walk_in) return 'person'
  const { client_id, external_customer_name: name, driver_name } = entry
  return !client_id && name && (!driver_name || driver_name === name) ? 'person' : 'client'
}

/** Where the form shows a person's details, by the field the server names. */
export const PERSON_FORM_FIELDS: Record<string, keyof YardEntryFormInput> = {
  external_customer_name: 'driver_name',
  external_customer_phone: 'driver_phone',
  external_customer_id_number: 'driver_id_number',
}

export const ENTRY_DEFAULTS: YardEntryFormInput = {
  owner_type: 'client',
  entry_reference_number: '',
  entry_type: 'standalone',
  cargo_type: 'container',
  container_number: '',
  container_type_id: null,
  container_load: null,
  bayan_number: '',
  condition_status: 0,
  storage_type: 0,
  pricing_basis: 0,
  yard_slot_id: null,
  client_id: null,
  shipment_id: null,
  shipment_container_id: null,
  transport_order_id: null,
  free_days: 0,
  is_hazardous: false,
  is_refrigerated: false,
  needs_special_handling: false,
}

export const optionalNumber = (value: number | null | undefined) =>
  value == null || Number.isNaN(Number(value)) ? null : Number(value)

/** register() options of a number that may be left empty. */
export const toNullableNumber = { setValueAs: (v: unknown) => (v === '' || v == null ? null : Number(v)) }

/** The form as the API takes it, without the yard and the place. */
export function entryPayload(
  data: YardEntryFormInput,
  { mode, terms, idImage, keepParcelFields = false }: { mode: PricingMode; terms: StorageTerms; idImage: File | null; keepParcelFields?: boolean }
) {
  const pricing =
    mode === 'agreement'
      ? {
          ...termsPayload(terms),
          // The server refuses these next to an agreement.
          free_days: 0,
          price: null,
          storage_type: data.storage_type === 1 ? null : optionalNumber(data.storage_type),
        }
      : {
          agreed_days: null,
          agreed_price: null,
          extra_day_rate: null,
          expected_exit_at: localInputToIso(data.expected_exit_at),
          free_days: data.free_days,
          price: optionalNumber(data.price),
          storage_type: optionalNumber(data.storage_type),
        }

  // What was typed before switching from parcels; a saved entry keeps what it has.
  const withParcelFields = data.cargo_type === 'parcels' || keepParcelFields

  const isPerson = data.owner_type === 'person'

  return {
    client_id: isPerson ? null : (data.client_id ?? null),
    shipment_id: data.shipment_id ?? null,
    shipment_container_id: data.shipment_container_id ?? null,
    transport_order_id: data.transport_order_id ?? null,
    entry_reference_number: emptyToNull(data.entry_reference_number),
    external_reference: emptyToNull(data.external_reference),
    external_customer_name: emptyToNull(isPerson ? data.driver_name : data.external_customer_name),
    external_customer_phone: isPerson ? emptyToNull(data.driver_phone) : null,
    external_customer_id_number: isPerson ? emptyToNull(data.driver_id_number) : null,
    item_description: emptyToNull(data.item_description),
    goods_description: emptyToNull(data.goods_description),
    condition_on_entry: emptyToNull(data.condition_on_entry),
    notes: emptyToNull(data.notes),
    inspection_notes: emptyToNull(data.inspection_notes),
    special_instructions: emptyToNull(data.special_instructions),
    entry_type: data.entry_type as YardEntryType,
    entered_at: localInputToIso(data.entered_at) ?? undefined,
    cargo_type: data.cargo_type ?? null,
    container_number: data.cargo_type === 'parcels' ? null : emptyToNull(data.container_number),
    container_type_id: data.cargo_type === 'parcels' || data.cargo_type === 'tank' ? null : (data.container_type_id ?? null),
    container_load: data.cargo_type === 'parcels' ? null : (data.container_load ?? null),
    bayan_number: emptyToNull(data.bayan_number),
    weight_kg: optionalNumber(data.weight_kg),
    volume_cbm: withParcelFields ? optionalNumber(data.volume_cbm) : null,
    packages_count: withParcelFields ? optionalNumber(data.packages_count) : null,
    seal_number: withParcelFields ? emptyToNull(data.seal_number) : null,
    driver_name: emptyToNull(data.driver_name),
    driver_phone: emptyToNull(data.driver_phone),
    driver_id_number: emptyToNull(data.driver_id_number),
    ...(idImage && { driver_id_image: idImage }),
    vehicle_plate: emptyToNull(data.vehicle_plate),
    transport_notice_number: emptyToNull(data.transport_notice_number),
    condition_status: optionalNumber(data.condition_status),
    pricing_basis: optionalNumber(data.pricing_basis),
    grace_period_hours: optionalNumber(data.grace_period_hours),
    is_hazardous: Boolean(data.is_hazardous),
    is_refrigerated: Boolean(data.is_refrigerated),
    needs_special_handling: Boolean(data.needs_special_handling),
    scanned_by_device: emptyToNull(data.scanned_by_device),
    ...pricing,
  }
}
