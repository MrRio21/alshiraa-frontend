import { z } from 'zod'
import { EntityStatus } from '@/features/master-data/types'

export const portSchema = z.object({
  code: z.string().min(1, 'كود الميناء مطلوب').max(50),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  country: z.string().max(100).optional().or(z.literal('')),
  status: z.nativeEnum(EntityStatus),
})

export type PortFormInput = z.infer<typeof portSchema>
