import { z } from 'zod'
import {
  TransportVehicleCategory,
  TransportVehicleOwnershipType,
  TransportVehicleStatus,
} from '../types/transportVehicle.types'
import {
  vehicleIsTrailer,
  vehicleRequiresCarrier,
} from '../utils/transportEnums'

const optionalYear = z.number().nullable().optional()

export const vehicleFormSchema = z
  .object({
    carrier_id: z.number().nullable().optional(),
    parent_vehicle_id: z.number().nullable().optional(),
    vehicle_code: z.string().min(1, 'رمز المركبة مطلوب'),
    vehicle_category: z.nativeEnum(TransportVehicleCategory),
    ownership_type: z.nativeEnum(TransportVehicleOwnershipType),
    plate_number: z.string().min(1, 'رقم اللوحة مطلوب'),
    plate_letters_ar: z.string().optional().nullable(),
    plate_letters_en: z.string().optional().nullable(),
    make: z.string().optional().nullable(),
    model: z.string().optional().nullable(),
    model_year: optionalYear,
    color: z.string().optional().nullable(),
    registration_expiry_date: z.string().optional().nullable(),
    insurance_expiry_date: z.string().optional().nullable(),
    operating_card_expiry_date: z.string().optional().nullable(),
    inspection_expiry_date: z.string().optional().nullable(),
    status: z.nativeEnum(TransportVehicleStatus).optional(),
  })
  .superRefine((data, ctx) => {
    if (vehicleRequiresCarrier(data.ownership_type) && !data.carrier_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['carrier_id'],
        message: 'شركة النقل مطلوبة للمركبات التابعة لناقل خارجي',
      })
    }
    if (vehicleIsTrailer(data.vehicle_category) && !data.parent_vehicle_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['parent_vehicle_id'],
        message: 'المركبة الأم مطلوبة للمقطورة',
      })
    }
  })

export type VehicleFormInput = z.infer<typeof vehicleFormSchema>
