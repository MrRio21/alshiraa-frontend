import { z } from 'zod'

export const transportRequestFormSchema = z.object({
  shipment_id: z.number({ error: 'الشحنة مطلوبة' }).min(1, 'الشحنة مطلوبة'),
  priority: z.enum(['normal', 'high', 'urgent']),
  notes: z.string().optional().nullable(),
})

export type TransportRequestFormInput = z.infer<typeof transportRequestFormSchema>

export const updateTransportRequestSchema = z.object({
  priority: z.enum(['normal', 'high', 'urgent']),
  notes: z.string().optional().nullable(),
})

export type UpdateTransportRequestFormInput = z.infer<typeof updateTransportRequestSchema>

export const cancelTransportRequestSchema = z.object({
  notes: z.string().optional().nullable(),
})

export type CancelTransportRequestFormInput = z.infer<typeof cancelTransportRequestSchema>

export const convertTransportRequestSchema = z.object({
  execution_type: z.enum(['company', 'external']),
  client_contract_id: z.number().nullable().optional(),
  customer_price: z.number().nullable().optional(),
  currency_code: z
    .string()
    .length(3, 'رمز العملة يجب أن يكون 3 أحرف')
    .optional()
    .nullable()
    .or(z.literal('')),
})

export type ConvertTransportRequestFormInput = z.infer<typeof convertTransportRequestSchema>
