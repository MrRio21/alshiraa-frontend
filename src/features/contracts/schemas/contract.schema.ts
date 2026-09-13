import { z } from 'zod'
import { t } from '@/i18n/t'

export const contractSchema = z
  .object({
    client_id: z.number().int().positive('العميل مطلوب'),
    contract_number: z
      .string()
      .min(1, 'رقم العقد مطلوب')
      .max(100, 'رقم العقد يجب ألا يتجاوز 100 حرف'),
    start_date: z.string().min(1, 'تاريخ البداية مطلوب'),
    end_date: z.string().min(1, 'تاريخ النهاية مطلوب'),
    status: z.enum([
      'draft',
      'pending_approval',
      'active',
      'expired',
      'cancelled',
    ]),
    payment_terms_days: z.number().int().min(0, 'يجب أن يكون 0 أو أكثر'),
    notes: z.string().optional().nullable(),
  })
  .refine((data) => !data.end_date || !data.start_date || data.end_date >= data.start_date, {
    message: 'تاريخ النهاية يجب أن يكون بعد أو يساوي تاريخ البداية',
    path: ['end_date'],
  })

export type ContractFormInput = z.infer<typeof contractSchema>

export const clearanceRateSchema = z
  .object({
    cargo_category: z.enum(['mixed_container', 'packages', 'bulk']),
    base_price: z.number({ error: 'السعر الأساسي مطلوب' }).min(0, 'يجب أن يكون 0 أو أكثر'),
    additional_container_price: z.number().min(0).nullable().optional(),
    is_active: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.cargo_category !== 'mixed_container' && data.additional_container_price != null) {
      ctx.addIssue({
        code: 'custom',
        path: ['additional_container_price'],
        message: t('سعر الحاويات الإضافية مسموح فقط لنوع الحاويات المختلطة'),
      })
    }
  })

export type ClearanceRateFormInput = z.infer<typeof clearanceRateSchema>

export const transportRateSchema = z
  .object({
    from_city_id: z.number().int().positive('مدينة الانطلاق مطلوبة'),
    to_city_id: z.number().int().positive('مدينة الوصول مطلوبة'),
    cargo_category: z.enum(['mixed_container', 'packages', 'bulk']),
    price: z.number({ error: 'السعر مطلوب' }).min(0, 'يجب أن يكون 0 أو أكثر'),
    is_active: z.boolean(),
  })
  .refine((data) => data.from_city_id !== data.to_city_id, {
    message: 'مدينة الوصول يجب أن تختلف عن مدينة الانطلاق',
    path: ['to_city_id'],
  })

export type TransportRateFormInput = z.infer<typeof transportRateSchema>
