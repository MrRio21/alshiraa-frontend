import { z } from 'zod'
import { t } from '@/i18n/t'

export const accountSchema = z.object({
  name_ar: z.string().trim().min(1, t('اسم الحساب مطلوب')).max(255),
  name_en: z.string().trim().max(255).optional(),
  is_active: z.boolean(),
})

export type AccountFormInput = z.infer<typeof accountSchema>
