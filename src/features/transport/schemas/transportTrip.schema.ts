import { z } from 'zod'

export const createTransportTripSchema = z.object({
  transport_order_id: z.number({ error: 'أمر النقل مطلوب' }).min(1, 'أمر النقل مطلوب'),
  planned_start_at: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  driver_id: z.number().nullable().optional(),
  vehicle_id: z.number().nullable().optional(),
  container_ids: z.array(z.number()).optional(),
})

export type CreateTransportTripFormInput = z.infer<typeof createTransportTripSchema>

export const updateTransportTripSchema = z.object({
  planned_start_at: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
})

export type UpdateTransportTripFormInput = z.infer<typeof updateTransportTripSchema>

export const assignTransportTripSchema = z
  .object({
    driver_id: z.number().nullable().optional(),
    vehicle_id: z.number().nullable().optional(),
  })
  .refine((data) => data.driver_id != null || data.vehicle_id != null, {
    message: 'اختر سائقاً أو مركبة على الأقل',
    path: ['driver_id'],
  })

export type AssignTransportTripFormInput = z.infer<typeof assignTransportTripSchema>

export const transitionTransportTripSchema = z.object({
  status: z.string().min(1, 'الحالة مطلوبة'),
  notes: z.string().optional().nullable(),
  occurred_at: z.string().optional().nullable(),
})

export type TransitionTransportTripFormInput = z.infer<typeof transitionTransportTripSchema>

export const cancelTransportTripSchema = z.object({
  notes: z.string().optional().nullable(),
})

export type CancelTransportTripFormInput = z.infer<typeof cancelTransportTripSchema>
