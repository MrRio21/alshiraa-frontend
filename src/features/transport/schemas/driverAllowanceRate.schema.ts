import { z } from 'zod'

const point = z.object({ type: z.enum(['city', 'port', 'yard']), id: z.number().int() })

/** Amount is kept as typed text (Arabic digits normalized by NumberInput). */
export const driverAllowanceRateSchema = z
  .object({
    from: point,
    to: point,
    amount: z
      .string()
      .trim()
      .min(1, 'المبلغ مطلوب')
      .refine((value) => !Number.isNaN(Number(value)) && Number(value) >= 0, 'أدخل مبلغاً صحيحاً'),
    is_active: z.boolean(),
    notes: z.string().max(1000).optional(),
  })
  .refine((d) => d.from.id > 0, { message: 'مكان البداية مطلوب', path: ['from'] })
  .refine((d) => d.to.id > 0, { message: 'مكان النهاية مطلوب', path: ['to'] })
  .refine((d) => d.from.id !== d.to.id, {
    message: 'مكان النهاية يجب أن يختلف عن مكان البداية',
    path: ['to'],
  })

export type DriverAllowanceRateFormInput = z.infer<typeof driverAllowanceRateSchema>
