import { z } from 'zod'
import { checkIdentity, identityFields } from '@/features/parties/utils/partyIdentity'

export const supplierSchema = z.object({
  code: z.string().max(50),
  ...identityFields,
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  email: z.string().email('بريد غير صالح').max(255).optional().or(z.literal('')),
  country_id: z.number().int().positive('الدولة مطلوبة'),
  is_active: z.boolean(),
  works_with_transport: z.boolean(),
  works_with_yards: z.boolean(),
  /** Days after the invoice date a credit purchase invoice falls due. */
  credit_days: z.number({ message: 'أدخل عدد صحيح' }).int('أدخل عدد صحيح').min(0, 'لا يقل عن صفر').max(3650),
}).refine((supplier) => supplier.works_with_transport || supplier.works_with_yards, {
  message: 'اختر نشاطاً واحداً على الأقل: النقل أو الساحات',
  path: ['works_with_transport'],
}).superRefine(checkIdentity)

export type SupplierFormInput = z.infer<typeof supplierSchema>
