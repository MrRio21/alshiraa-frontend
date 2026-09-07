import { z } from 'zod'
import { YARD_SLOT_STATUSES } from '../types/yardSlot.type'

export const yardSchema = z.object({
  code: z.string().min(1, 'كود الساحة مطلوب').max(100),
  name_ar: z.string().min(2, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  city_id: z.number({ error: 'المدينة مطلوبة' }).int().positive('المدينة مطلوبة'),
  location: z.string().max(255).optional().or(z.literal('')),
  capacity: z
    .number({ message: 'السعة يجب أن تكون رقمًا' })
    .int('السعة يجب أن تكون عددًا صحيحًا')
    .min(0, 'السعة لا يمكن أن تكون سالبة')
    .nullable()
    .optional(),
  is_active: z.boolean(),
  notes: z.string().max(2000).optional().or(z.literal('')),
})

export type YardFormInput = z.infer<typeof yardSchema>

export const yardSlotSchema = z.object({
  slot_code: z.string().min(1, 'كود الموقع مطلوب').max(100),
  slot_type: z.string().max(50).optional().or(z.literal('')),
  zone: z.string().max(50).optional().or(z.literal('')),
  row: z.string().max(255).optional().or(z.literal('')),
  column: z.string().max(255).optional().or(z.literal('')),
  slot_number: z.string().max(50).optional().or(z.literal('')),
  capacity_units: z
    .number({ message: 'السعة يجب أن تكون رقمًا' })
    .int('السعة يجب أن تكون عددًا صحيحًا')
    .min(1, 'السعة يجب أن تكون 1 على الأقل')
    .nullable()
    .optional(),
  status: z.enum(YARD_SLOT_STATUSES).optional(),
  notes: z.string().max(1000).optional().or(z.literal('')),
})

export type YardSlotFormInput = z.infer<typeof yardSlotSchema>
