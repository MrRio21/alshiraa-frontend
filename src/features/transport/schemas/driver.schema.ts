import { z } from 'zod'
import type { TransportDriverType } from '../types/transportDriver.types'
import { t } from '@/i18n/t'

const driverTypes = ['company', 'external'] as const satisfies readonly TransportDriverType[]

export const driverFormSchema = z
  .object({
    carrier_id: z.number().nullable().optional(),
    driver_code: z.string().min(1, 'رمز السائق مطلوب'),
    name_ar: z.string().min(1, 'الاسم بالعربية مطلوب'),
    name_en: z.string().optional().nullable(),
    phone: z.string().optional().nullable(),
    identity_number: z.string().optional().nullable(),
    license_number: z.string().optional().nullable(),
    license_expiry_date: z.string().optional().nullable(),
    driver_type: z.enum(driverTypes),
    is_active: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.driver_type === 'external' && !data.carrier_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['carrier_id'],
        message: t('شركة النقل مطلوبة لسائق الناقل الخارجي'),
      })
    }
  })

export type DriverFormInput = z.infer<typeof driverFormSchema>
