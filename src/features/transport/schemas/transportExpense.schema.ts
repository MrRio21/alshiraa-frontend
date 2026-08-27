import { z } from 'zod'

export const createTransportExpenseSchema = z.object({
  expense_type: z.string().trim().min(1, 'نوع المصروف مطلوب').max(100),
  amount: z.number({ error: 'المبلغ مطلوب' }).min(0, 'المبلغ يجب أن يكون 0 أو أكثر'),
  currency_code: z
    .string()
    .trim()
    .length(3, 'رمز العملة يجب أن يكون 3 أحرف')
    .optional()
    .nullable()
    .or(z.literal('')),
  expense_date: z.string().min(1, 'تاريخ المصروف مطلوب'),
  notes: z.string().optional().nullable(),
})

export type CreateTransportExpenseFormInput = z.infer<typeof createTransportExpenseSchema>

export const updateTransportExpenseSchema = createTransportExpenseSchema.partial()

export type UpdateTransportExpenseFormInput = z.infer<typeof updateTransportExpenseSchema>

export const cancelTransportExpenseSchema = z.object({
  notes: z.string().max(2000, 'سبب الإلغاء يجب ألا يتجاوز 2000 حرف').optional().nullable(),
})

export type CancelTransportExpenseFormInput = z.infer<typeof cancelTransportExpenseSchema>
