import { z } from 'zod'
import { EntityStatus } from '@/features/master-data/types'

export const agentSchema = z.object({
  name_ar: z.string().min(2, 'الاسم بالعربية مطلوب'),
  name_en: z.string().min(2, 'الاسم بالإنجليزية مطلوب'),
  phone: z.string().optional().or(z.literal('')),
  email: z.string().email('بريد غير صالح').optional().or(z.literal('')),
  commission_rate: z
    .number()
    .min(0, 'نسبة العمولة لا يمكن أن تكون سالبة')
    .max(100, 'نسبة العمولة لا يمكن أن تتجاوز 100')
    .optional()
    .or(z.literal(undefined)),
  status: z.nativeEnum(EntityStatus),
})

export type AgentFormInput = z.infer<typeof agentSchema>
