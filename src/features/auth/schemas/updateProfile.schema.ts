import { z } from 'zod'

export const updateProfileSchema = z.object({
  name: z.string().min(1, 'الاسم مطلوب').max(255),
  email: z.string().email('البريد الإلكتروني غير صالح').max(255),
})

export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>
