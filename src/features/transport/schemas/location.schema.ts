import { z } from 'zod'
import { EntityStatus } from '@/features/master-data/types'
import { TransportLocationType } from '../types/transportLocation.types'
import { locationTypeUsesClient } from '../utils/transportEnums'

export const locationFormSchema = z
  .object({
    client_id: z.number().nullable().optional(),
    location_code: z.string().min(1, 'رمز الموقع مطلوب'),
    name_ar: z.string().min(1, 'الاسم بالعربية مطلوب'),
    name_en: z.string().optional().nullable(),
    location_type: z.nativeEnum(TransportLocationType),
    city: z.string().min(1, 'المدينة مطلوبة'),
    district: z.string().optional().nullable(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    contact_name: z.string().optional().nullable(),
    contact_phone: z.string().optional().nullable(),
    requires_appointment: z.boolean().optional(),
    status: z.nativeEnum(EntityStatus).optional(),
  })
  .superRefine((data, ctx) => {
    if (locationTypeUsesClient(data.location_type) && !data.client_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['client_id'],
        message: 'العميل مطلوب لمواقع نوع عميل',
      })
    }
  })

export type LocationFormInput = z.infer<typeof locationFormSchema>
