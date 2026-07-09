import { z } from 'zod'

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    email: z.string().email('البريد الإلكتروني غير صالح'),
    password: z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'),
    password_confirmation: z.string().min(8),
  })
  .refine((d) => d.password === d.password_confirmation, {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['password_confirmation'],
  })

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>
