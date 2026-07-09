import { z } from 'zod'
import { EntityStatus } from '@/features/master-data/types'

export const terminalSchema = z.object({
  port_id: z.number().min(1, 'الميناء مطلوب'),
  code: z.string().max(50).optional().or(z.literal('')),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  status: z.nativeEnum(EntityStatus),
})

export type TerminalFormInput = z.infer<typeof terminalSchema>
