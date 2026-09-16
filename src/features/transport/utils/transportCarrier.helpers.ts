import type { CarrierFormValues } from '../schemas/carrier.schema'
import type { CreateTransportCarrierInput } from '../types/transportCarrier.types'

function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function toCarrierPayload(
  data: CarrierFormValues,
  options?: { unlinkSupplier?: boolean }
): CreateTransportCarrierInput {
  return {
    carrier_code: data.carrier_code.trim(),
    name_ar: data.name_ar.trim(),
    name_en: emptyToNull(data.name_en),
    contact_person_name: emptyToNull(data.contact_person_name),
    phone: emptyToNull(data.phone),
    email: emptyToNull(data.email),
    cr_number: emptyToNull(data.cr_number),
    vat_number: emptyToNull(data.vat_number),
    city_id: data.city_id ?? null,
    is_active: data.is_active,
    ...(data.supplier_mode === 'existing'
      ? { supplier_id: data.supplier_id ?? null }
      : data.supplier_mode === 'create'
        ? { create_supplier: true }
        : options?.unlinkSupplier
          ? { supplier_id: null }
          : {}),
  }
}
