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
