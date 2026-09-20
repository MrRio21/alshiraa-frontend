import { z } from 'zod'
import { t } from '@/i18n/t'


const nameField = z.string().min(1, 'الاسم مطلوب')
const emailField = z.string().email('البريد الإلكتروني غير صالح')
const passwordField = z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل')
const coverageIdsField = z.array(z.number().int().positive())

function requireCoverageWhenRepresentative(
  data: { requires_representative_coverage: boolean; representative_coverage_area_ids: number[] },
  ctx: z.RefinementCtx
) {
  if (data.requires_representative_coverage && data.representative_coverage_area_ids.length < 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['representative_coverage_area_ids'],
      message: t('نطاق عمل المندوب مطلوب'),
    })
  }
}

export const createUserSchema = z
  .object({
    name: nameField,
    email: emailField,
    password: passwordField,
    password_confirmation: z.string().min(1, 'تأكيد كلمة المرور مطلوب'),
    department_id: z.number().int().positive().nullable(),
    representative_coverage_area_ids: coverageIdsField,
    requires_representative_coverage: z.boolean(),
  })
  .refine((d) => d.password === d.password_confirmation, {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['password_confirmation'],
  })
  .superRefine(requireCoverageWhenRepresentative)

export type CreateUserFormData = z.infer<typeof createUserSchema>

export const updateUserSchema = z
  .object({
    name: nameField,
    email: emailField,
    password: z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل').optional().or(z.literal('')),
    password_confirmation: z.string().optional().or(z.literal('')),
    status: z.union([z.literal(0), z.literal(1)]),
    department_id: z.number().int().positive().nullable().optional(),
    representative_coverage_area_ids: coverageIdsField,
    requires_representative_coverage: z.boolean(),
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
  .superRefine(requireCoverageWhenRepresentative)

export type UpdateUserFormData = z.infer<typeof updateUserSchema>

export const syncUserRolesSchema = z.object({
  roles: z.array(z.string()),
})

export type SyncUserRolesFormData = z.infer<typeof syncUserRolesSchema>

export const syncUserPermissionsSchema = z.object({
  permissions: z.array(z.string()),
})

export type SyncUserPermissionsFormData = z.infer<typeof syncUserPermissionsSchema>
