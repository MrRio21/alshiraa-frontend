import { z } from 'zod'

export const supplierSchema = z.object({
  code: z.string().min(1, 'كود المورد مطلوب').max(50),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  email: z.string().email('بريد غير صالح').max(255).optional().or(z.literal('')),
  country_id: z.number().int().positive('الدولة مطلوبة'),
  is_active: z.boolean(),
})

export type SupplierFormInput = z.infer<typeof supplierSchema>
