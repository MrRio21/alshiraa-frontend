import { z } from 'zod'

export const terminalSchema = z.object({
  port_id: z.number().int().positive('الميناء مطلوب'),
  code: z.string().max(50).optional().or(z.literal('')),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  is_active: z.boolean(),
})

export type TerminalFormInput = z.infer<typeof terminalSchema>
