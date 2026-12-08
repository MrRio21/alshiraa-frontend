import { z } from 'zod'

export const carrierContractSchema = z
  .object({
    transport_carrier_id: z.number().int().positive('الناقل مطلوب'),
    start_date: z.string().min(1, 'تاريخ البداية مطلوب'),
    end_date: z.string().min(1, 'تاريخ النهاية مطلوب'),
    status: z.enum(['draft', 'pending_approval', 'active', 'expired', 'cancelled']),
    payment_terms_days: z.number().int().min(0, 'يجب أن يكون 0 أو أكثر'),
    notes: z.string().optional().nullable(),
  })
  .refine((data) => !data.end_date || !data.start_date || data.end_date >= data.start_date, {
    message: 'تاريخ النهاية يجب أن يكون بعد أو يساوي تاريخ البداية',
    path: ['end_date'],
  })

export type CarrierContractFormInput = z.infer<typeof carrierContractSchema>

const point = z.object({ type: z.enum(['city', 'port', 'yard']), id: z.number().int() })

export const carrierTransportRateSchema = z
  .object({
    from: point,
    to: point,
    cargo_category: z.enum(['mixed_container', 'packages', 'bulk']),
    price: z.number({ error: 'السعر مطلوب' }).min(0, 'يجب أن يكون 0 أو أكثر'),
    is_active: z.boolean(),
  })
  .refine((d) => d.from.id > 0, { message: 'نقطة الانطلاق مطلوبة', path: ['from'] })
  .refine((d) => d.to.id > 0, { message: 'نقطة الوصول مطلوبة', path: ['to'] })
  .refine((d) => d.from.id !== d.to.id, {
    message: 'نقطة الوصول يجب أن تختلف عن نقطة الانطلاق',
    path: ['to'],
  })

export type CarrierTransportRateFormInput = z.infer<typeof carrierTransportRateSchema>
