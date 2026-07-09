import { z } from 'zod'

export const attachmentNameSchema = z.object({
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  is_required: z.boolean(),
})

export type AttachmentNameFormInput = z.infer<typeof attachmentNameSchema>
