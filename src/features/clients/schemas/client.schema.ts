import { z } from 'zod'

/**
 * Frontend validation aligned with Backend StoreClientRequest / UpdateClientRequest.
 * Does NOT include legacy fields (`client_code`, `vat_number`, `cr_number`, `country`, `status`, `name`).
 */
export const clientSchema = z.object({
  code: z.string().max(50).optional().or(z.literal('')),
  user_id: z.number().int().positive().nullable().optional(),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  group_type: z.string().max(100).optional().or(z.literal('')),
  invoice_type: z.number().int().min(0),
  commercial_registration: z.string().max(100).optional().or(z.literal('')),
  tax_number: z.string().max(100).optional().or(z.literal('')),
  cr_expiry_date: z.string().optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  email: z.string().email('بريد غير صالح').max(255).optional().or(z.literal('')),
  received_via: z.string().max(100).optional().or(z.literal('')),
  credit_limit: z.number().min(0).nullable().optional(),
  credit_days: z.number().int().min(0).nullable().optional(),
  country_id: z.number().int().positive().nullable().optional(),
  default_payment_responsibility: z.number().int().min(0),
  default_agent_id: z.number().int().positive().nullable().optional(),
  default_follow_up_user_id: z.number().int().positive('مسؤول المتابعة مطلوب'),
  notes: z.string().optional().or(z.literal('')),
  account_number: z.string().max(100).optional().or(z.literal('')),
  address: z.string().max(500).optional().or(z.literal('')),
  relationship_started_at: z.string().optional().or(z.literal('')),
  show_in_all_branches: z.boolean(),
  is_active: z.boolean(),
})

export type ClientFormInput = z.infer<typeof clientSchema>
