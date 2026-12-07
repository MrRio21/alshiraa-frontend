import { z } from 'zod'
import { CARGO_FORMS, OPERATION_TYPES, SHIPMENT_MODES } from '@/features/transport/utils/shipmentLabels'
import { CONTAINER_SIZES, CONTAINER_TYPES } from '../constants/transportShipment.constants'

const optionalText = z.string().trim().optional().nullable()

const requiredId = (message: string) =>
  z.number({ error: message }).int().positive(message)

const optionalId = z.number().int().positive().nullable().optional()

const optionalDate = z
  .string()
  .optional()
  .nullable()
  .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), 'تاريخ غير صالح')

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((value) => !value || /^https?:\/\//i.test(value), 'الرابط يجب أن يبدأ بـ http:// أو https://')

/** '' (nothing picked) or one of the fixed values. */
const optionalChoice = <T extends readonly [string, ...string[]]>(values: T) =>
  z.union([z.enum(values), z.literal('')]).optional().nullable()

/** ISO 6346: 4 letters then 7 digits (MSKU1234567) — any case, stored upper-case. */
export const CONTAINER_NUMBER_PATTERN = /^[A-Za-z]{4}\d{7}$/
export const CONTAINER_NUMBER_MESSAGE = 'رقم الحاوية 4 حروف ثم 7 أرقام (مثال: MSKU1234567)'

export const PICKUP_PLACE_TYPES = ['port', 'yard', 'city'] as const
export const CONTAINER_PICKUP_PLACE_TYPES = ['yard', 'city'] as const

/**
 * A container row. `own_pickup` / `own_delivery` are form-only switches:
 * off → the container follows the shipment; on → the filled fields are sent
 * as the container's own (blank ones still come from the shipment).
 */
export const transportShipmentContainerSchema = z
  .object({
    container_number: z
      .string()
      .trim()
      .min(1, 'رقم الحاوية مطلوب')
      .regex(CONTAINER_NUMBER_PATTERN, CONTAINER_NUMBER_MESSAGE),
    container_size: optionalChoice(CONTAINER_SIZES),
    container_type: optionalChoice(CONTAINER_TYPES),
    return_due_date: optionalDate,

    own_pickup: z.boolean().optional(),
    pickup_place_type: optionalChoice(CONTAINER_PICKUP_PLACE_TYPES),
    pickup_yard_id: optionalId,
    pickup_city_id: optionalId,
    pickup_location_url: optionalUrl,

    own_delivery: z.boolean().optional(),
    delivery_city_id: optionalId,
    location_url: optionalUrl,
    recipient_name: optionalText,
    recipient_phone: z.string().trim().max(50).optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (!value.own_pickup) return
    if (value.pickup_place_type === 'yard' && !value.pickup_yard_id) {
      ctx.addIssue({ code: 'custom', path: ['pickup_yard_id'], message: 'اختر ساحة الاستلام' })
    }
    if (value.pickup_place_type === 'city' && !value.pickup_city_id) {
      ctx.addIssue({ code: 'custom', path: ['pickup_city_id'], message: 'اختر مدينة الاستلام' })
    }
  })

export const transportShipmentHeaderSchema = z.object({
  client_id: requiredId('العميل مطلوب'),
  sub_client_id: optionalId,
  client_reference_number: optionalText,
  // Not every transport customer has a customs declaration.
  bayan_number: optionalText,
  bl_number: z.string().trim().min(1, 'رقم البوليصة مطلوب'),
  operation_type: z.enum(OPERATION_TYPES, { error: 'نوع العملية مطلوب' }),
  shipment_mode: z.enum(SHIPMENT_MODES, { error: 'وسيلة الشحن مطلوبة' }),
  cargo_form: z.enum(CARGO_FORMS, { error: 'شكل الحمولة مطلوب' }),
  shipping_line_id: optionalId,
  port_of_entry_id: optionalId,
  /** 0 normal, 1 high, 2 urgent — the transport order starts with it. */
  priority: z.number().int().min(0).max(2).optional(),
  notes: optionalText,

  // The goods — the transport order copies these when it is created.
  cargo_description: z.string().trim().max(2000, 'الوصف طويل جدًا').optional().nullable(),
  packages_count: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine((value) => !value || /^\d+$/.test(value), 'عدد الطرود يجب أن يكون رقمًا صحيحًا'),
  gross_weight: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine((value) => !value || /^\d+(\.\d+)?$/.test(value), 'الوزن يجب أن يكون رقمًا موجبًا'),

  // Pickup: port (the port above) / yard / city — see refinePickup().
  pickup_place_type: z.enum(PICKUP_PLACE_TYPES, { error: 'حدد موقع الاستلام' }),
  pickup_yard_id: optionalId,
  pickup_city_id: optionalId,
  pickup_location_url: optionalUrl,
  delivery_city_id: requiredId('مدينة التسليم مطلوبة'),
  location_url: optionalUrl,
  recipient_name: optionalText,
  recipient_phone: z.string().trim().min(1, 'رقم المستلم مطلوب').max(50),
  requested_delivery_at: optionalText,
  delivery_notes: optionalText,
})

type PickupFields = {
  pickup_place_type?: (typeof PICKUP_PLACE_TYPES)[number]
  port_of_entry_id?: number | null
  pickup_yard_id?: number | null
  pickup_city_id?: number | null
}

/**
 * A port on the shipment is the pickup — nothing else is needed. Without a
 * port the pickup is a yard or a city, and that place is required.
 */
export function refinePickup(value: PickupFields, ctx: z.RefinementCtx) {
  if (value.port_of_entry_id) return
  if (value.pickup_place_type === 'port') {
    ctx.addIssue({ code: 'custom', path: ['port_of_entry_id'], message: 'اختر الميناء' })
  }
  if (value.pickup_place_type === 'yard' && !value.pickup_yard_id) {
    ctx.addIssue({ code: 'custom', path: ['pickup_yard_id'], message: 'اختر ساحة الاستلام' })
  }
  if (value.pickup_place_type === 'city' && !value.pickup_city_id) {
    ctx.addIssue({ code: 'custom', path: ['pickup_city_id'], message: 'مدينة الاستلام مطلوبة' })
  }
}

export const createTransportShipmentSchema = transportShipmentHeaderSchema
  .extend({
    return_due_date: optionalDate,
    containers: z.array(transportShipmentContainerSchema),
  })
  .superRefine((value, ctx) => {
    refinePickup(value, ctx)
    // Containers exist only for container cargo (the form clears them otherwise).
    if (value.cargo_form !== 'container') return
    if (value.containers.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['containers'], message: 'أضف حاوية واحدة على الأقل' })
    }
    const seen = new Map<string, number>()
    value.containers.forEach((container, index) => {
      const key = container.container_number.trim().toUpperCase()
      if (!key) return
      if (seen.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['containers', index, 'container_number'],
          message: 'رقم الحاوية مكرر في نفس الشحنة',
        })
      } else {
        seen.set(key, index)
      }
    })
  })

/** Edit form — the operation number is editable for managers/admins/developers only. */
export const transportShipmentEditSchema = transportShipmentHeaderSchema
  .extend({
    transaction_number: z.string().trim().min(1, 'رقم العملية مطلوب').max(100, 'رقم العملية طويل جدًا').optional(),
  })
  .superRefine(refinePickup)

export type TransportShipmentHeaderValues = z.infer<typeof transportShipmentHeaderSchema>
export type TransportShipmentEditValues = z.infer<typeof transportShipmentEditSchema>
export type CreateTransportShipmentValues = z.infer<typeof createTransportShipmentSchema>
export type TransportShipmentContainerValues = z.infer<typeof transportShipmentContainerSchema>

/** Empty strings become null so optional fields are cleared, not sent as "". */
export function blankToNull<T extends Record<string, unknown>>(values: T): T {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(values)) {
    result[key] = typeof value === 'string' && value.trim() === '' ? null : value
  }
  return result as T
}
