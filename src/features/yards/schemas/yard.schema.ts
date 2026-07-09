import { z } from 'zod'

export const yardSchema = z.object({
  name_ar: z.string().min(2, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  location: z.string().max(500).optional().or(z.literal('')),
  capacity: z
    .number()
    .int('السعة يجب أن تكون عددًا صحيحًا')
    .positive('السعة يجب أن تكون رقمًا موجبًا'),
})

export type YardFormInput = z.infer<typeof yardSchema>
