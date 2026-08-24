import { z } from 'zod'

export const documentTypeSchema = z.object({
  code: z.string().max(100).optional().or(z.literal('')),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  module_name: z.string().max(100).optional().or(z.literal('')),
  is_active: z.boolean(),
})

export type DocumentTypeFormInput = z.infer<typeof documentTypeSchema>
