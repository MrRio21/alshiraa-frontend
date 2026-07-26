import { z } from 'zod'
import {
  TransportExecutionType,
  TransportOrderPriority,
  TransportScope,
} from '../types/transportOrder.type'

export const transportOrderFormSchema = z
  .object({
    shipment_id: z.number({ error: 'الشحنة مطلوبة' }).min(1, 'الشحنة مطلوبة'),
    container_id: z.number().nullable().optional(),
    client_id: z.number().nullable().optional(),
    sub_client_id: z.number().nullable().optional(),
    pickup_location_id: z.number().nullable().optional(),
    delivery_location_id: z.number().nullable().optional(),
    execution_type: z.nativeEnum(TransportExecutionType),
    transport_scope: z.nativeEnum(TransportScope),
    cargo_description: z.string().optional().nullable(),
    quantity: z.number().nullable().optional(),
    weight_kg: z.number().nullable().optional(),
    required_pickup_at: z.string().optional().nullable(),
    required_delivery_at: z.string().optional().nullable(),
    receiver_name: z.string().optional().nullable(),
    receiver_phone: z.string().optional().nullable(),
    warehouse_contact_name: z.string().optional().nullable(),
    warehouse_contact_phone: z.string().optional().nullable(),
    customer_price: z.number().nullable().optional(),
    currency_code: z.string().length(3, 'رمز العملة يجب أن يكون 3 أحرف'),
    priority: z.nativeEnum(TransportOrderPriority),
    instructions: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    assigned_to: z.number().nullable().optional(),
  })
  .refine(
    (data) => {
      if (!data.required_pickup_at || !data.required_delivery_at) return true
      return new Date(data.required_delivery_at) >= new Date(data.required_pickup_at)
    },
    {
      message: 'موعد التسليم يجب أن يكون بعد أو يساوي موعد التحميل',
      path: ['required_delivery_at'],
    }
  )

export type TransportOrderFormInput = z.infer<typeof transportOrderFormSchema>

export const cancelTransportOrderSchema = z.object({
  cancellation_reason: z.string().min(1, 'سبب الإلغاء مطلوب'),
})

export type CancelTransportOrderFormInput = z.infer<typeof cancelTransportOrderSchema>

export const assignResponsibleUserSchema = z.object({
  assigned_to: z.number({ error: 'المستخدم مطلوب' }).min(1, 'المستخدم مطلوب'),
})

export type AssignResponsibleUserFormInput = z.infer<typeof assignResponsibleUserSchema>

export const markReadyTransportOrderSchema = z.object({
  notes: z.string().optional().nullable(),
})

export type MarkReadyTransportOrderFormInput = z.infer<typeof markReadyTransportOrderSchema>

export function transportOrderFormToPayload(data: TransportOrderFormInput) {
  return {
    shipment_id: data.shipment_id,
    container_id: data.container_id ?? null,
    client_id: data.client_id ?? null,
    sub_client_id: data.sub_client_id ?? null,
    pickup_location_id: data.pickup_location_id ?? null,
    delivery_location_id: data.delivery_location_id ?? null,
    execution_type: data.execution_type,
    transport_scope: data.transport_scope,
    cargo_description: data.cargo_description ?? null,
    quantity: data.quantity ?? null,
    weight_kg: data.weight_kg ?? null,
    required_pickup_at: data.required_pickup_at ?? null,
    required_delivery_at: data.required_delivery_at ?? null,
    receiver_name: data.receiver_name ?? null,
    receiver_phone: data.receiver_phone ?? null,
    warehouse_contact_name: data.warehouse_contact_name ?? null,
    warehouse_contact_phone: data.warehouse_contact_phone ?? null,
    customer_price: data.customer_price ?? null,
    currency_code: data.currency_code || 'SAR',
    priority: data.priority,
    instructions: data.instructions ?? null,
    notes: data.notes ?? null,
    assigned_to: data.assigned_to ?? null,
  }
}
