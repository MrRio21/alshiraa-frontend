import { z } from 'zod'
import { t } from '@/i18n/t'

/** HTML selects submit "true"/"false"; defaults and loaded records use boolean. */
const formBoolean = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((value) => value === true || value === 'true')

const optionalText = z.string().optional().nullable()

const optionalEmail = z.preprocess((value) => {
  if (value == null) return null
  if (typeof value !== 'string') return value
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}, z.string().email('بريد إلكتروني غير صالح').nullable().optional())

export const carrierFormSchema = z
  .object({
    carrier_code: z.string().trim().min(1, 'رمز الشركة مطلوب'),
    name_ar: z.string().trim().min(1, 'الاسم بالعربية مطلوب'),
    name_en: optionalText,
    contact_person_name: optionalText,
    phone: optionalText,
    email: optionalEmail,
    cr_number: optionalText,
    vat_number: optionalText,
    city_id: z.number().nullable().optional(),
    is_active: formBoolean,
    supplier_mode: z.enum(['none', 'existing', 'create']),
    supplier_id: z.number().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.supplier_mode === 'existing' && !data.supplier_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['supplier_id'],
        message: t('اختر المورد المرتبط'),
      })
    }
  })

export type CarrierFormInput = z.input<typeof carrierFormSchema>
export type CarrierFormValues = z.output<typeof carrierFormSchema>
