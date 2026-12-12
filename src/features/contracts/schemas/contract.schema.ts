import { z } from 'zod'

export const contractSchema = z
  .object({
    client_id: z.number().int().positive('العميل مطلوب'),
    start_date: z.string().min(1, 'تاريخ البداية مطلوب'),
    end_date: z.string().min(1, 'تاريخ النهاية مطلوب'),
    status: z.enum([
      'draft',
      'pending_approval',
      'active',
      'expired',
      'cancelled',
    ]),
    payment_terms_days: z.number().int().min(0, 'يجب أن يكون 0 أو أكثر'),
    reverse_route_same_price: z.boolean(),
    notes: z.string().optional().nullable(),
  })
  .refine((data) => !data.end_date || !data.start_date || data.end_date >= data.start_date, {
    message: 'تاريخ النهاية يجب أن يكون بعد أو يساوي تاريخ البداية',
    path: ['end_date'],
  })

export type ContractFormInput = z.infer<typeof contractSchema>

export const transportRateSchema = z
  .object({
    from: z.object({ type: z.enum(['city', 'port', 'yard']), id: z.number().int() }),
    to: z.object({ type: z.enum(['city', 'port', 'yard']), id: z.number().int() }),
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

export type TransportRateFormInput = z.infer<typeof transportRateSchema>

export const serviceRateSchema = z.object({
  service_id: z.number().int().positive('الخدمة مطلوبة'),
  price: z.number({ error: 'السعر مطلوب' }).min(0, 'يجب أن يكون 0 أو أكثر'),
  is_active: z.boolean(),
})

export type ServiceRateFormInput = z.infer<typeof serviceRateSchema>
