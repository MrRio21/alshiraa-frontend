import { z } from 'zod'
import { t } from '@/i18n/t'

export const brokerSchema = z.object({
  name_ar: z.string().trim().min(1, { error: () => t('الاسم بالعربية مطلوب') }).max(255),
  name_en: z.string().trim().min(1, { error: () => t('الاسم بالإنجليزية مطلوب') }).max(255),
  phone: z.string().trim().min(1, { error: () => t('رقم الهاتف مطلوب') }).max(50),
  percentage: z
    .number({ error: () => t('النسبة مطلوبة') })
    .min(0, { error: () => t('النسبة لا يمكن أن تكون سالبة') })
    .max(100, { error: () => t('النسبة لا يمكن أن تتجاوز 100') }),
  address: z.string().trim().max(500).optional().or(z.literal('')),
  is_active: z.boolean(),
})

export type BrokerFormInput = z.infer<typeof brokerSchema>

export function toBrokerPayload(data: BrokerFormInput): {
  name_ar: string
  name_en: string
  phone: string
  percentage: number
  address: string | null
  is_active: boolean
} {
  return {
    name_ar: data.name_ar.trim(),
    name_en: data.name_en.trim(),
    phone: data.phone.trim(),
    percentage: Number(data.percentage),
    address: data.address?.trim() ? data.address.trim() : null,
    is_active: data.is_active,
  }
}
