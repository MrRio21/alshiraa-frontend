import { z } from 'zod'
import type {
  CreateTransportOrderFromShipmentPayload,
  TransportOrder,
  TransportOrderContainer,
  UpdateTransportOrderContainerPlanningPayload,
  UpdateTransportOrderPlanningPayload,
} from '../types/transportOrder.type'

export const cancelTransportOrderSchema = z.object({
  cancellation_reason: z.string().min(1, 'سبب الإلغاء مطلوب'),
})

export type CancelTransportOrderFormInput = z.infer<typeof cancelTransportOrderSchema>

export const assignTransportOrderSchema = z.object({
  driver_id: z.number({ error: 'السائق مطلوب' }).min(1, 'السائق مطلوب'),
  vehicle_id: z.number({ error: 'المركبة مطلوبة' }).min(1, 'المركبة مطلوبة'),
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

/** Kept for Finance order-price dialog type compatibility. Not used by Transport UI. */
export const updateTransportOrderCustomerPriceSchema = z.object({
  customer_price: customerPriceSchema,
})

export type UpdateTransportOrderCustomerPriceFormInput = z.infer<
  typeof updateTransportOrderCustomerPriceSchema
>

export const updateTransportOrderContainerPriceSchema = z.object({
  customer_price: customerPriceSchema,
})

export type UpdateTransportOrderContainerPriceFormInput = z.infer<
  typeof updateTransportOrderContainerPriceSchema
>

export const transportOrderPlanningSchema = z.object({
  pickup_city_id: z.number({ error: 'مدينة الاستلام مطلوبة' }).min(1, 'مدينة الاستلام مطلوبة'),
  delivery_city_id: z.number({ error: 'مدينة التسليم مطلوبة' }).min(1, 'مدينة التسليم مطلوبة'),
  pickup_location_id: z.number().nullable().optional(),
  delivery_location_id: z.number().nullable().optional(),
  pickup_location_url: z.string().trim().optional().nullable().or(z.literal('')),
  location_url: z.string().trim().optional().nullable().or(z.literal('')),
  receiver_name: z.string().trim().max(255, 'الاسم طويل جداً').optional().nullable().or(z.literal('')),
  receiver_phone: z.string().trim().max(50, 'رقم الهاتف طويل جداً').optional().nullable().or(z.literal('')),
})

const optionalFormText = (max?: number) => {
  const base = max ? z.string().trim().max(max, 'النص طويل جداً') : z.string().trim()
  return base.optional().nullable().or(z.literal(''))
}

/**
 * Execution / scheduling details the backend accepts on order creation.
 * Cargo (description, quantity, weight) is taken from the shipment by the
 * backend; pricing fields are intentionally absent (Finance owns them).
 */
export const transportOrderExecutionSchema = z.object({
  execution_type: z.enum(['company', 'external'], { error: 'نوع التنفيذ مطلوب' }),
  carrier_id: z.number().nullable().optional(),
  priority: z.number().int().min(0).max(2),
  required_pickup_at: optionalFormText(),
  required_delivery_at: optionalFormText(),
  instructions: optionalFormText(),
  notes: optionalFormText(),
})

export const createTransportOrderFromShipmentSchema = transportOrderPlanningSchema
  .extend(transportOrderExecutionSchema.shape)
  .extend({
    // A port picked as the place; its city is copied into *_city_id.
    pickup_port_id: z.number().nullable().optional(),
    delivery_port_id: z.number().nullable().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.execution_type === 'external' && !(value.carrier_id && value.carrier_id > 0)) {
      ctx.addIssue({ code: 'custom', path: ['carrier_id'], message: 'اختر الناقل الخارجي' })
    }
    if (
      value.required_pickup_at &&
      value.required_delivery_at &&
      value.required_delivery_at < value.required_pickup_at
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['required_delivery_at'],
        message: 'موعد التسليم يجب أن يكون بعد موعد الاستلام',
      })
    }
  })
export const updateTransportOrderPlanningSchema = transportOrderPlanningSchema

export type TransportOrderPlanningFormInput = z.infer<typeof transportOrderPlanningSchema>
export type TransportOrderExecutionFormInput = z.infer<typeof transportOrderExecutionSchema>
export type CreateTransportOrderFromShipmentFormInput = z.input<typeof createTransportOrderFromShipmentSchema>
export type UpdateTransportOrderPlanningFormInput = TransportOrderPlanningFormInput

export const EMPTY_TRANSPORT_ORDER_PLANNING_FORM: TransportOrderPlanningFormInput = {
  pickup_city_id: 0,
  delivery_city_id: 0,
  pickup_location_id: null,
  delivery_location_id: null,
  pickup_location_url: '',
  location_url: '',
  receiver_name: '',
  receiver_phone: '',
}

export const EMPTY_TRANSPORT_ORDER_EXECUTION_FORM: TransportOrderExecutionFormInput = {
  execution_type: 'company',
  carrier_id: null,
  priority: 0,
  required_pickup_at: '',
  required_delivery_at: '',
  instructions: '',
  notes: '',
}

export const EMPTY_CREATE_TRANSPORT_ORDER_FORM: CreateTransportOrderFromShipmentFormInput = {
  ...EMPTY_TRANSPORT_ORDER_PLANNING_FORM,
  ...EMPTY_TRANSPORT_ORDER_EXECUTION_FORM,
  pickup_port_id: null,
  delivery_port_id: null,
}

/** <input type="datetime-local"> value (local time) → ISO string, '' → undefined. */
function localDateTimeToIso(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed) return undefined
  const date = new Date(trimmed)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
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
): CreateTransportOrderFromShipmentPayload {
  return {
    shipment_id: shipmentId,
    pickup_city_id: data.pickup_city_id,
    delivery_city_id: data.delivery_city_id,
    pickup_location_id: optionalId(data.pickup_location_id),
    delivery_location_id: optionalId(data.delivery_location_id),
    // The form is prefilled from the shipment, so an empty field means the
    // planner cleared it: send null (clears) rather than omitting (falls back).
    pickup_location_url: optionalText(data.pickup_location_url) ?? null,
    location_url: optionalText(data.location_url) ?? null,
    receiver_name: optionalText(data.receiver_name) ?? null,
    receiver_phone: optionalText(data.receiver_phone) ?? null,

    pickup_port_id: optionalId(data.pickup_port_id),
    delivery_port_id: optionalId(data.delivery_port_id),

    execution_type: data.execution_type,
    carrier_id: data.execution_type === 'external' ? optionalId(data.carrier_id) : undefined,
    priority: data.priority,
    // Prefilled from the queue / shipment — an emptied date is cleared too.
    required_pickup_at: localDateTimeToIso(data.required_pickup_at) ?? null,
    required_delivery_at: localDateTimeToIso(data.required_delivery_at) ?? null,
    instructions: optionalText(data.instructions),
    notes: optionalText(data.notes),
  }
}

export function updateTransportOrderPlanningFormToPayload(
  data: UpdateTransportOrderPlanningFormInput
): UpdateTransportOrderPlanningPayload {
  return {
    pickup_city_id: data.pickup_city_id,
    delivery_city_id: data.delivery_city_id,
    pickup_location_id: optionalId(data.pickup_location_id) ?? null,
    delivery_location_id: optionalId(data.delivery_location_id) ?? null,
    pickup_location_url: optionalText(data.pickup_location_url) ?? null,
    location_url: optionalText(data.location_url) ?? null,
    receiver_name: optionalText(data.receiver_name) ?? null,
    receiver_phone: optionalText(data.receiver_phone) ?? null,
  }
}

export function transportOrderToPlanningForm(
  order: TransportOrder
): TransportOrderPlanningFormInput {
  return {
    pickup_city_id: order.pickup_city_id ?? order.pickup?.city_id ?? 0,
    delivery_city_id: order.delivery_city_id ?? order.delivery?.city_id ?? 0,
    pickup_location_id:
      order.pickup_location_id ?? order.pickup?.location_id ?? order.pickup?.location?.id ?? null,
    delivery_location_id:
      order.delivery_location_id ??
      order.delivery?.location_id ??
      order.delivery?.location?.id ??
      null,
    pickup_location_url: order.pickup_location_url ?? order.pickup?.location_url ?? '',
    location_url: order.location_url ?? order.delivery?.location_url ?? '',
    receiver_name: order.receiver_name ?? order.delivery?.receiver_name ?? '',
    receiver_phone: order.receiver_phone ?? order.delivery?.receiver_phone ?? '',
  }
}

export function transportOrderContainerToPlanningForm(
  container: TransportOrderContainer,
  order?: TransportOrder | null
): TransportOrderPlanningFormInput {
  const orderForm = order ? transportOrderToPlanningForm(order) : EMPTY_TRANSPORT_ORDER_PLANNING_FORM
  return {
    pickup_city_id: container.pickup?.city_id ?? orderForm.pickup_city_id,
    delivery_city_id: container.delivery?.city_id ?? orderForm.delivery_city_id,
    pickup_location_id:
      container.pickup?.location_id ??
      container.pickup?.location?.id ??
      orderForm.pickup_location_id ??
      null,
    delivery_location_id:
      container.delivery?.location_id ??
      container.delivery?.location?.id ??
      orderForm.delivery_location_id ??
      null,
    pickup_location_url: container.pickup?.location_url ?? orderForm.pickup_location_url ?? '',
    location_url: container.delivery?.location_url ?? orderForm.location_url ?? '',
    receiver_name: container.receiver_name ?? orderForm.receiver_name ?? '',
    receiver_phone: container.receiver_phone ?? orderForm.receiver_phone ?? '',
  }
}

function normalizedPlanningValue(
  key: keyof TransportOrderPlanningFormInput,
  value: TransportOrderPlanningFormInput[keyof TransportOrderPlanningFormInput]
): string | number | null {
  if (key === 'pickup_city_id' || key === 'delivery_city_id') {
    return typeof value === 'number' && value > 0 ? value : 0
  }
  if (key === 'pickup_location_id' || key === 'delivery_location_id') {
    return typeof value === 'number' && value > 0 ? value : null
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed ? trimmed : null
  }
  return value ?? null
}

/** Backend marks a container as overridden whenever a planning key is present. Send diffs only. */
export function transportOrderContainerPlanningFormToPayload(
  current: TransportOrderPlanningFormInput,
  original: TransportOrderPlanningFormInput
): UpdateTransportOrderContainerPlanningPayload | null {
  const payload: UpdateTransportOrderContainerPlanningPayload = {}
  const keys: Array<keyof TransportOrderPlanningFormInput> = [
    'pickup_city_id',
    'pickup_location_id',
    'pickup_location_url',
    'delivery_city_id',
    'delivery_location_id',
    'location_url',
    'receiver_name',
    'receiver_phone',
  ]

  for (const key of keys) {
    const next = normalizedPlanningValue(key, current[key])
    const prev = normalizedPlanningValue(key, original[key])
    if (next === prev) continue
    if (key === 'pickup_city_id' || key === 'delivery_city_id') {
      payload[key] = typeof next === 'number' && next > 0 ? next : null
      continue
    }
    if (key === 'pickup_location_id' || key === 'delivery_location_id') {
      payload[key] = typeof next === 'number' && next > 0 ? next : null
      continue
    }
    payload[key] = typeof next === 'string' ? next : next == null ? null : String(next)
  }

  return Object.keys(payload).length > 0 ? payload : null
}
