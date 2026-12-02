import { z } from 'zod'
import type { TransportVehicleOwnershipType } from '../types/transportVehicle.types'
import { t } from '@/i18n/t'

const ownershipTypes = ['company', 'external'] as const satisfies readonly TransportVehicleOwnershipType[]

/** Empty number inputs arrive as "" / NaN and must not block submit silently. */
const optionalNullableNumber = z.preprocess((value) => {
  if (value === '' || value === null || value === undefined) return null
  const num = Number(value)
  return Number.isNaN(num) ? null : num
}, z.number().min(0, 'يجب أن يكون 0 أو أكثر').nullable().optional())

const optionalModelYear = z.preprocess((value) => {
  if (value === '' || value === null || value === undefined) return null
  const num = Number(value)
  // Empty number inputs can surface as 0; year is optional so treat it as unset.
  if (Number.isNaN(num) || num === 0) return null
  return num
}, z
  .number()
  .int('سنة الموديل يجب أن تكون رقماً صحيحاً')
  .min(1900, 'سنة الموديل غير صالحة')
  .max(2100, 'سنة الموديل غير صالحة')
  .nullable()
  .optional())

/** HTML selects submit "true"/"false"; defaults and loaded records use boolean. */
const formBoolean = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((value) => value === true || value === 'true')

export const vehicleFormSchema = z
  .object({
    carrier_id: z.number().nullable().optional(),
    default_driver_id: z.number().nullable().optional(),
    plate_number: z.string().min(1, 'رقم اللوحة مطلوب'),
    plate_type: z.string().optional().nullable(),
    vehicle_type: z.string().optional().nullable(),
    ownership_type: z.enum(ownershipTypes),
    make: z.string().optional().nullable(),
    model: z.string().optional().nullable(),
    model_year: optionalModelYear,
    capacity_weight_kg: optionalNullableNumber,
    color: z.string().optional().nullable(),
    chassis_number: z.string().optional().nullable(),
    registration_number: z.string().optional().nullable(),
    owner_name: z.string().optional().nullable(),
    owner_id_number: z.string().max(50).optional().nullable(),
    registered_user_name: z.string().optional().nullable(),
    registered_user_id_number: z.string().max(50).optional().nullable(),
    registration_type: z.string().optional().nullable(),
    passenger_capacity: optionalNullableNumber,
    is_active: formBoolean,
  })
  .superRefine((data, ctx) => {
    if (data.ownership_type === 'external' && !data.carrier_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['carrier_id'],
        message: t('شركة النقل مطلوبة للمركبات التابعة لناقل خارجي'),
      })
    }
  })

export type VehicleFormInput = z.input<typeof vehicleFormSchema>
export type VehicleFormValues = z.output<typeof vehicleFormSchema>
