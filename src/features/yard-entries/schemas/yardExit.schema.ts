import { z } from 'zod'

const optionalText = (max: number) => z.string().max(max).optional().or(z.literal(''))

export const yardExitSchema = z.object({
  exited_at: z.string().optional(),
  free_days_used: z.number().int().nonnegative().optional().nullable(),
  storage_amount: z.number().nonnegative().optional().nullable(),
  services_amount: z.number().nonnegative().optional().nullable(),
  extra_fees: z.number().nonnegative().optional().nullable(),
  condition_on_exit: optionalText(500),
  inspection_notes: optionalText(2000),
  released_to_name: optionalText(255),
  released_to_phone: optionalText(50),
  notes: optionalText(2000),
  payment_type: z.enum(['cash', 'credit']).nullable().optional(),
  payment_method: z.enum(['cash', 'card', 'bank_transfer']).nullable().optional(),
  payment_reference: optionalText(100),
  payment_due_date: z.string().optional(),
})

export type YardExitFormInput = z.infer<typeof yardExitSchema>
