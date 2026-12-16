import { z } from 'zod'
import { t } from '@/i18n/t'

/** Spaces dropped and upper-cased, as the server stores it. */
export const normalizeIban = (value: string) => value.replace(/\s+/g, '').toUpperCase()

export const accountSchema = z.object({
  name_ar: z.string().trim().min(1, { error: () => t('اسم الحساب مطلوب') }).max(255),
  name_en: z.string().trim().max(255).optional(),
  is_active: z.boolean(),
  // bank accounts only
  iban: z
    .string()
    .optional()
    .refine((value) => !value?.trim() || /^SA\d{22}$/.test(normalizeIban(value)), { error: () => t('الآيبان السعودي: SA و 22 رقماً') }),
  account_number: z.string().trim().max(30).optional(),
  swift_code: z
    .string()
    .optional()
    .refine((value) => !value?.trim() || /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(value.trim().toUpperCase()), { error: () => t('رمز السويفت 8 أو 11 حرفاً') }),
  is_public: z.boolean(),
})

export type AccountFormInput = z.infer<typeof accountSchema>
