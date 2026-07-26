import { z } from 'zod'

export const createRoleSchema = z.object({
  name: z.string().min(1, 'اسم الدور مطلوب'),
  guard_name: z.string().optional(),
  permissions: z.array(z.string()),
})

export type CreateRoleFormData = z.infer<typeof createRoleSchema>

export const updateRoleSchema = z.object({
  name: z.string().min(1, 'اسم الدور مطلوب'),
  guard_name: z.string().optional(),
  permissions: z.array(z.string()),
})

export type UpdateRoleFormData = z.infer<typeof updateRoleSchema>
