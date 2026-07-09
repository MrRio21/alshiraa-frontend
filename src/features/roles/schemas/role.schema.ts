import { z } from 'zod'

export const roleSchema = z.object({
  name: z.string().min(1, 'اسم الدور مطلوب'),
  permissions: z.array(z.string()),
})

export type RoleFormData = z.infer<typeof roleSchema>
