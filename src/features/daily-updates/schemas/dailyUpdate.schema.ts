import { z } from 'zod'

export const dailyUpdateFormSchema = z
  .object({
    shipment_id: z.number().int().positive().optional(),
    update_date: z.string().min(1, 'تاريخ التحديث مطلوب'),
    update_date_hijri: z.string().optional(),
    vessel_status_id: z.number().int().positive().optional(),
    clearance_status_id: z.number().int().positive().optional(),
    customs_payment_status: z.number().int().min(0).max(2).optional(),
    customs_fees_amount: z.number().min(0).optional(),
    delivery_order_status: z.number().int().min(0).max(1),
    delivery_order_expiry_date: z.string().optional(),
    has_ground_rent: z.boolean(),
    ground_rent_amount: z.number().min(0).optional(),
    notes: z.string().optional(),
  })
  .refine((data) => !data.has_ground_rent || data.ground_rent_amount !== undefined, {
    message: 'قيمة رسوم الأرضيات مطلوبة عند تفعيل الرسوم',
    path: ['ground_rent_amount'],
  })

export type DailyUpdateFormData = z.infer<typeof dailyUpdateFormSchema>

export const dailyUpdateShareSchema = z.object({
  recipient: z.string().optional(),
  subject: z.string().optional(),
  additional_message: z.string().optional(),
})

export type DailyUpdateShareFormData = z.infer<typeof dailyUpdateShareSchema>
