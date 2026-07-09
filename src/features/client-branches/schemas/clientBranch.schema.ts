import { z } from 'zod'

export const clientBranchSchema = z.object({
  client_id: z.number().min(1, 'العميل الرئيسي مطلوب'),
  name: z.string().min(1, 'الاسم مطلوب').max(255),
  name_ar: z.string().min(2, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
})

export type ClientBranchFormInput = z.infer<typeof clientBranchSchema>
