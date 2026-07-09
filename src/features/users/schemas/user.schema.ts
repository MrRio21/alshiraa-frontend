import { z } from 'zod'

export const updateUserSchema = z
  .object({
    name: z.string().min(1, 'الاسم مطلوب'),
    email: z.string().email('البريد الإلكتروني غير صالح'),
    password: z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل').optional().or(z.literal('')),
    password_confirmation: z.string().optional().or(z.literal('')),
  })
  .refine(
    (d) => {
      if (d.password && d.password.length > 0) {
        return d.password === d.password_confirmation
      }
      return true
    },
    { message: 'كلمتا المرور غير متطابقتين', path: ['password_confirmation'] }
  )

export type UpdateUserFormData = z.infer<typeof updateUserSchema>

export const assignRolesSchema = z.object({
  roles: z.array(z.string()).min(1, 'يرجى تحديد دور واحد على الأقل'),
})

export type AssignRolesFormData = z.infer<typeof assignRolesSchema>
