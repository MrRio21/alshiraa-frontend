import { z } from 'zod'

export const transportOrderFormSchema = z.object({
  transport_request_id: z.number({ error: 'طلب النقل مطلوب' }).min(1, 'طلب النقل مطلوب'),
  execution_type: z.enum(['company', 'external']).optional(),
  client_contract_id: z.number().nullable().optional(),
  customer_price: z.number().nullable().optional(),
  currency_code: z
    .string()
    .length(3, 'رمز العملة يجب أن يكون 3 أحرف')
    .optional()
    .nullable()
    .or(z.literal('')),
  notes: z.string().optional().nullable(),
})

export type TransportOrderFormInput = z.infer<typeof transportOrderFormSchema>

export const cancelTransportOrderSchema = z.object({
  cancellation_reason: z.string().min(1, 'سبب الإلغاء مطلوب'),
})

export type CancelTransportOrderFormInput = z.infer<typeof cancelTransportOrderSchema>

export const assignTransportOrderSchema = z.object({
  driver_id: z.number({ error: 'السائق مطلوب' }).min(1, 'السائق مطلوب'),
  vehicle_id: z.number({ error: 'المركبة مطلوبة' }).min(1, 'المركبة مطلوبة'),
  assigned_to: z.number().nullable().optional(),
})

export type AssignTransportOrderFormInput = z.infer<typeof assignTransportOrderSchema>

export const markReadyTransportOrderSchema = z.object({
  notes: z.string().optional().nullable(),
})

export type MarkReadyTransportOrderFormInput = z.infer<typeof markReadyTransportOrderSchema>

export const attachOrderContainerSchema = z.object({
  shipment_container_id: z.number({ error: 'الحاوية مطلوبة' }).min(1, 'الحاوية مطلوبة'),
})

export type AttachOrderContainerFormInput = z.infer<typeof attachOrderContainerSchema>

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .nullable()
  .or(z.literal(''))
  .refine((value) => !value || value === '' || isValidHttpUrl(value), 'رابط غير صالح')

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export const createTransportOrderFromShipmentSchema = z.object({
  pickup_city_id: z.number({ error: 'مدينة الاستلام مطلوبة' }).min(1, 'مدينة الاستلام مطلوبة'),
  delivery_city_id: z.number({ error: 'مدينة التسليم مطلوبة' }).min(1, 'مدينة التسليم مطلوبة'),
  pickup_location_id: z.number().nullable().optional(),
  pickup_location_url: optionalUrl,
  delivery_location_id: z.number().nullable().optional(),
  location_url: optionalUrl,
  receiver_name: z.string().trim().max(255, 'الاسم طويل جداً').optional().nullable().or(z.literal('')),
  receiver_phone: z.string().trim().max(50, 'رقم الهاتف طويل جداً').optional().nullable().or(z.literal('')),
})

export type CreateTransportOrderFromShipmentFormInput = z.infer<
  typeof createTransportOrderFromShipmentSchema
>

export function transportOrderFormToPayload(data: TransportOrderFormInput) {
  return {
    transport_request_id: data.transport_request_id,
    execution_type: data.execution_type,
    client_contract_id: data.client_contract_id ?? null,
    customer_price: data.customer_price ?? null,
    currency_code: data.currency_code || null,
    notes: data.notes ?? null,
  }
}

function optionalText(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

function optionalId(value: number | null | undefined): number | undefined {
  return value && value > 0 ? value : undefined
}

export function createTransportOrderFromShipmentFormToPayload(
  shipmentId: number,
  data: CreateTransportOrderFromShipmentFormInput
) {
  return {
    shipment_id: shipmentId,
    pickup_city_id: data.pickup_city_id,
    delivery_city_id: data.delivery_city_id,
    pickup_location_id: optionalId(data.pickup_location_id),
    delivery_location_id: optionalId(data.delivery_location_id),
    pickup_location_url: optionalText(data.pickup_location_url),
    location_url: optionalText(data.location_url),
    receiver_name: optionalText(data.receiver_name),
    receiver_phone: optionalText(data.receiver_phone),
  }
}
