import { z } from 'zod'

/** Amount is kept as typed text (Arabic digits normalized by NumberInput). */
export const driverServiceAllowanceSchema = z.object({
  service_id: z.number().int().positive('الخدمة مطلوبة'),
  amount: z
    .string()
    .trim()
    .min(1, 'المبلغ مطلوب')
    .refine((value) => !Number.isNaN(Number(value)) && Number(value) >= 0, 'أدخل مبلغاً صحيحاً'),
  is_active: z.boolean(),
  notes: z.string().max(1000).optional(),
})

export type DriverServiceAllowanceFormInput = z.infer<typeof driverServiceAllowanceSchema>
