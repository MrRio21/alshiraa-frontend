import { z } from 'zod'

export const freightForwarderSchema = z.object({
  code: z.string().min(1, 'الكود مطلوب').max(50),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  email: z.string().email('بريد غير صالح').max(255).optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  is_active: z.boolean(),
})

export type FreightForwarderFormInput = z.infer<typeof freightForwarderSchema>
