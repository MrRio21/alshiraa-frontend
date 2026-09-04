import { z } from 'zod'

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

const customerPriceSchema = z
  .number({ error: 'سعر العميل مطلوب' })
  .refine((value) => !Number.isNaN(value), 'سعر العميل مطلوب')
  .positive('سعر العميل يجب أن يكون أكبر من صفر')

export const createTransportOrderFromShipmentSchema = z.object({
  pickup_city_id: z.number({ error: 'مدينة الاستلام مطلوبة' }).min(1, 'مدينة الاستلام مطلوبة'),
  delivery_city_id: z.number({ error: 'مدينة التسليم مطلوبة' }).min(1, 'مدينة التسليم مطلوبة'),
  pickup_location_id: z.number().nullable().optional(),
  delivery_location_id: z.number().nullable().optional(),
  pickup_location_url: z.string().trim().optional().nullable().or(z.literal('')),
  location_url: z.string().trim().optional().nullable().or(z.literal('')),
  receiver_name: z.string().trim().max(255, 'الاسم طويل جداً').optional().nullable().or(z.literal('')),
  receiver_phone: z.string().trim().max(50, 'رقم الهاتف طويل جداً').optional().nullable().or(z.literal('')),
  customer_price: customerPriceSchema,
})

export const updateTransportOrderCustomerPriceSchema = z.object({
  customer_price: customerPriceSchema,
})

export type UpdateTransportOrderCustomerPriceFormInput = z.infer<
  typeof updateTransportOrderCustomerPriceSchema
>

export type CreateTransportOrderFromShipmentFormInput = z.infer<
  typeof createTransportOrderFromShipmentSchema
>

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
    customer_price: data.customer_price,
    currency_code: 'SAR',
  }
}
