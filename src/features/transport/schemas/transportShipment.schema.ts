import { z } from 'zod'
import { CARGO_FORMS, OPERATION_TYPES, SHIPMENT_MODES } from '@/features/shipments/utils/shipmentLabels'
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

export const transportShipmentContainerSchema = z.object({
  container_number: z.string().trim().min(1, 'رقم الحاوية مطلوب').max(50, 'رقم الحاوية طويل جدًا'),
  container_size: optionalChoice(CONTAINER_SIZES),
  container_type: optionalChoice(CONTAINER_TYPES),
  return_due_date: optionalDate,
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

  pickup_city_id: requiredId('مدينة الاستلام مطلوبة'),
  pickup_location_url: optionalUrl,
  delivery_city_id: requiredId('مدينة التسليم مطلوبة'),
  location_url: optionalUrl,
  recipient_name: optionalText,
  recipient_phone: z.string().trim().min(1, 'رقم المستلم مطلوب').max(50),
  requested_delivery_at: optionalText,
  delivery_notes: optionalText,
})

export const createTransportShipmentSchema = transportShipmentHeaderSchema
  .extend({
    return_due_date: optionalDate,
    containers: z.array(transportShipmentContainerSchema),
  })
  .superRefine((value, ctx) => {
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
export const transportShipmentEditSchema = transportShipmentHeaderSchema.extend({
  transaction_number: z.string().trim().min(1, 'رقم العملية مطلوب').max(100, 'رقم العملية طويل جدًا').optional(),
})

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
