import { z } from 'zod'
import type { TransportVehicleOwnershipType } from '../types/transportVehicle.types'

const ownershipTypes = ['company', 'external'] as const satisfies readonly TransportVehicleOwnershipType[]

export const vehicleFormSchema = z
  .object({
    carrier_id: z.number().nullable().optional(),
    vehicle_code: z.string().min(1, 'رمز المركبة مطلوب'),
    plate_number: z.string().min(1, 'رقم اللوحة مطلوب'),
    plate_type: z.string().optional().nullable(),
    vehicle_type: z.string().optional().nullable(),
    ownership_type: z.enum(ownershipTypes),
    make: z.string().optional().nullable(),
    model: z.string().optional().nullable(),
    model_year: z.number().nullable().optional(),
    capacity_weight_kg: z.number().nullable().optional(),
    is_active: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.ownership_type === 'external' && !data.carrier_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['carrier_id'],
        message: 'شركة النقل مطلوبة للمركبات التابعة لناقل خارجي',
      })
    }
  })

export type VehicleFormInput = z.infer<typeof vehicleFormSchema>
