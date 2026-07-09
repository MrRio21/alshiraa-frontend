import { z } from 'zod'

export const yardExitSchema = z.object({
  exit_date: z.string().optional(),
  grace_period_days: z.number().int().nonnegative().optional().nullable(),
  storage_fees: z.number().nonnegative().optional(),
  handling_fees: z.number().nonnegative().optional(),
  extra_fees: z.number().nonnegative().optional(),
  condition_on_exit: z.number().int().min(0).max(2).optional(),
  inspection_notes: z.string().max(1000).optional().or(z.literal('')),
  receiver_name: z.string().max(255).optional().or(z.literal('')),
  receiver_phone: z.string().max(30).optional().or(z.literal('')),
  notes: z.string().max(1000).optional().or(z.literal('')),
})

export type YardExitFormInput = z.infer<typeof yardExitSchema>
