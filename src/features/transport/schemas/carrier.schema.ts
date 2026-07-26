import { z } from 'zod'
import { EntityStatus } from '@/features/master-data/types'

export const carrierFormSchema = z.object({
  carrier_code: z.string().min(1, 'رمز الشركة مطلوب'),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب'),
  name_en: z.string().optional().nullable(),
  contact_person_name: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z
    .string()
    .optional()
    .nullable()
    .refine((v) => !v || z.string().email().safeParse(v).success, {
      message: 'بريد إلكتروني غير صالح',
    }),
  cr_number: z.string().optional().nullable(),
  vat_number: z.string().optional().nullable(),
  country: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  status: z.nativeEnum(EntityStatus).optional(),
})

export type CarrierFormInput = z.infer<typeof carrierFormSchema>
