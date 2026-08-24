import { z } from 'zod'

export const departmentSchema = z.object({
  code: z.string().min(1, 'الكود مطلوب').max(50),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(150),
  name_en: z.string().min(1, 'الاسم بالإنجليزية مطلوب').max(150),
  is_active: z.boolean(),
})

export type DepartmentFormInput = z.infer<typeof departmentSchema>
