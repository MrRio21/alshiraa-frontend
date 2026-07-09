import { z } from 'zod'

export const yardSlotSchema = z.object({
  slot_number: z.string().min(1, 'رقم الموقع مطلوب').max(50),
  zone: z.string().max(50).optional().or(z.literal('')),
  row: z
    .number()
    .int()
    .positive()
    .optional()
    .nullable(),
  column: z
    .number()
    .int()
    .positive()
    .optional()
    .nullable(),
})

export type YardSlotFormInput = z.infer<typeof yardSlotSchema>
