import { z } from 'zod'

/**
 * Frontend validation aligned with Backend StoreClientRequest / UpdateClientRequest.
 * Does NOT include legacy fields (`client_code`, `vat_number`, `cr_number`, `country`, `status`, `name`).
 */
export const clientSchema = z.object({
  code: z.string().max(50).optional().or(z.literal('')),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  invoice_type: z.number().int().min(0),
  commercial_registration: z.string().max(100).optional().or(z.literal('')),
  tax_number: z.string().max(100).optional().or(z.literal('')),
  cr_expiry_date: z.string().optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  email: z.string().email('بريد غير صالح').max(255).optional().or(z.literal('')),
  /** Yard form only, never sent: a cash client is one with no credit days. */
  payment_type: z.enum(['cash', 'credit']).optional(),
  credit_limit: z.number().min(0).nullable().optional(),
  credit_days: z.number().int().min(0).nullable().optional(),
  country_id: z.number().int().positive().nullable().optional(),
  notes: z.string().optional().or(z.literal('')),
  account_number: z.string().max(100).optional().or(z.literal('')),
  address: z.string().max(500).optional().or(z.literal('')),
  relationship_started_at: z.string().optional().or(z.literal('')),
  show_in_all_branches: z.boolean(),
  works_with_transport: z.boolean(),
  works_with_yards: z.boolean(),
  is_active: z.boolean(),
}).refine((client) => client.works_with_transport || client.works_with_yards, {
  message: 'اختر نشاطاً واحداً على الأقل: النقل أو الساحات',
  path: ['works_with_transport'],
}).refine((data) => data.payment_type !== 'credit' || (data.credit_days ?? 0) > 0, {
  path: ['credit_days'],
  message: 'أدخل أيام الائتمان للعميل الآجل',
})

export type ClientFormInput = z.infer<typeof clientSchema>
