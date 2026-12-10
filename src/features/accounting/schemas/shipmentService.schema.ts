import { z } from 'zod'

const decimalText = (required: string) =>
  z
    .string()
    .trim()
    .min(1, required)
    .refine((value) => !Number.isNaN(Number(value)), 'أدخل رقماً صحيحاً')

/** Numbers are kept as typed text (Arabic digits normalized by NumberInput). */
export const shipmentServiceSchema = z.object({
  service_id: z.number().int().positive('الخدمة مطلوبة'),
  transport_trip_id: z.number().int().nullable(),
  quantity: decimalText('الكمية مطلوبة').refine((value) => Number(value) > 0, 'الكمية يجب أن تكون أكبر من صفر'),
  unit_label: z.string().max(50).optional(),
  /** Empty = the contract price. */
  price: z
    .string()
    .trim()
    .refine((value) => value === '' || (!Number.isNaN(Number(value)) && Number(value) >= 0), 'أدخل سعراً صحيحاً'),
  notes: z.string().max(1000).optional(),
})

export type ShipmentServiceFormInput = z.infer<typeof shipmentServiceSchema>
