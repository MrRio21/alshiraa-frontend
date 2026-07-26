import { z } from 'zod'

export const createPermissionSchema = z.object({
  name: z.string().min(1, 'اسم الصلاحية مطلوب'),
  guard_name: z.string().optional(),
})

export type CreatePermissionFormData = z.infer<typeof createPermissionSchema>
