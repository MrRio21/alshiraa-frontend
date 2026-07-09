import { z } from 'zod'

export const clientSchema = z.object({
  client_code: z.string().min(1, 'كود العميل مطلوب').max(100),
  name: z.string().min(1, 'الاسم مطلوب').max(255),
  name_ar: z.string().min(2, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  group_type: z.string().max(100).optional().or(z.literal('')),
  status: z.number().int().min(0).max(1),
  invoice_type: z.number().int().min(0).max(2),
  phone: z.string().max(50).optional().or(z.literal('')),
  email: z.string().email('بريد غير صالح').max(255).optional().or(z.literal('')),
  vat_number: z.string().max(15).optional().or(z.literal('')),
  cr_number: z.string().max(50).optional().or(z.literal('')),
  cr_expiry_date: z.string().optional().or(z.literal('')),
  received_via: z.string().max(100).optional().or(z.literal('')),
  credit_limit: z.number().min(0).nullable().optional(),
  credit_days: z.number().min(0).nullable().optional(),
  country: z.string().max(100).optional().nullable().or(z.literal('')),
  default_payment_responsibility: z.number().int().min(0).max(1),
  default_agent_id: z.number().nullable().optional(),
  notes: z.string().optional().or(z.literal('')),
  show_in_all_branches: z.boolean().nullable().optional(),
})

export type ClientFormInput = z.infer<typeof clientSchema>
