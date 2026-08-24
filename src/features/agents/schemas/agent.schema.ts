import { z } from 'zod'

export const agentSchema = z.object({
  code: z.string().min(1, 'كود الوكيل مطلوب').max(50),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  phone: z.string().min(1, 'رقم الهاتف مطلوب').max(50),
  email: z.string().email('بريد غير صالح').max(255).optional().or(z.literal('')),
  commission_rate: z
    .number()
    .min(0, 'نسبة العمولة لا يمكن أن تكون سالبة')
    .max(100, 'نسبة العمولة لا يمكن أن تتجاوز 100')
    .optional(),
  is_active: z.boolean(),
})

export type AgentFormInput = z.infer<typeof agentSchema>
