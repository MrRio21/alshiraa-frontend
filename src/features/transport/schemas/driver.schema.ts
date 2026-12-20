import { z } from 'zod'
import type { TransportDriverType } from '../types/transportDriver.types'
import { t } from '@/i18n/t'
import { extraPaperSchema, portPermitSchema } from './paper.schema'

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
    /** A newly picked copy (the stored one is shown from the driver record). */
    license_file: z.instanceof(File).nullable().optional(),
    driver_card_number: z.string().optional().nullable(),
    driver_card_issue_date: z.string().optional().nullable(),
    driver_card_expiry_date: z.string().optional().nullable(),
    driver_card_file: z.instanceof(File).nullable().optional(),
    port_permits: z.array(portPermitSchema),
    extra_papers: z.array(extraPaperSchema).max(30),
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
    if (data.driver_card_issue_date && data.driver_card_expiry_date && data.driver_card_expiry_date < data.driver_card_issue_date) {
      ctx.addIssue({
        code: 'custom',
        path: ['driver_card_expiry_date'],
        message: t('تاريخ الانتهاء قبل تاريخ الإصدار'),
      })
    }
    const ports = data.port_permits.map((permit) => permit.port_id)
    data.port_permits.forEach((permit, index) => {
      if (permit.port_id !== null && ports.indexOf(permit.port_id) !== index) {
        ctx.addIssue({ code: 'custom', path: ['port_permits', index, 'port_id'], message: t('لكل ميناء تصريح واحد') })
      }
    })
  })

export type { ExtraPaperFormInput } from './paper.schema'

export type DriverFormInput = z.infer<typeof driverFormSchema>
