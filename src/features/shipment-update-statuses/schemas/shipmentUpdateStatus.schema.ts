import { z } from 'zod'

export const shipmentUpdateStatusSchema = z.object({
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'اللون يجب أن يكون بصيغة #RRGGBB')
    .optional()
    .or(z.literal('')),
  is_active: z.boolean(),
})

export type ShipmentUpdateStatusFormInput = z.infer<typeof shipmentUpdateStatusSchema>
