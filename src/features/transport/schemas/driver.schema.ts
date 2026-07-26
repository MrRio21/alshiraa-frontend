import { z } from 'zod'
import { TransportDriverType, TransportDriverStatus } from '../types/transportDriver.types'
import { driverRequiresCarrier } from '../utils/transportEnums'

export const driverFormSchema = z
  .object({
    carrier_id: z.number().nullable().optional(),
    driver_code: z.string().min(1, 'رمز السائق مطلوب'),
    name_ar: z.string().min(1, 'الاسم بالعربية مطلوب'),
    name_en: z.string().optional().nullable(),
    phone: z.string().optional().nullable(),
    identity_number: z.string().optional().nullable(),
    identity_expiry_date: z.string().optional().nullable(),
    nationality: z.string().optional().nullable(),
    license_number: z.string().optional().nullable(),
    license_expiry_date: z.string().min(1, 'تاريخ انتهاء الرخصة مطلوب'),
    driver_type: z.nativeEnum(TransportDriverType),
    status: z.nativeEnum(TransportDriverStatus).optional(),
  })
  .superRefine((data, ctx) => {
    if (driverRequiresCarrier(data.driver_type) && !data.carrier_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['carrier_id'],
        message: 'شركة النقل مطلوبة لسائق الناقل الخارجي',
      })
    }
  })

export type DriverFormInput = z.infer<typeof driverFormSchema>
