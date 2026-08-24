import { z } from 'zod'

export const yardExitSchema = z.object({
  exited_at: z.string().optional(),
  free_days_used: z.number().int().nonnegative().optional().nullable(),
  storage_amount: z.number().nonnegative().optional().nullable(),
  services_amount: z.number().nonnegative().optional().nullable(),
  condition_on_exit: z.string().max(500).optional().or(z.literal('')),
  released_to_name: z.string().max(255).optional().or(z.literal('')),
  released_to_phone: z.string().max(30).optional().or(z.literal('')),
  notes: z.string().max(1000).optional().or(z.literal('')),
})

export type YardExitFormInput = z.infer<typeof yardExitSchema>
