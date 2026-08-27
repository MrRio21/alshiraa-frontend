import { z } from 'zod'

const optionalNullableString = z
  .string()
  .max(255)
  .optional()
  .nullable()
  .transform((v) => (v?.trim() ? v.trim() : null))

const optionalReceiverName = z
  .string()
  .max(255)
  .optional()
  .nullable()
  .transform((v) => (v?.trim() ? v.trim() : null))

const optionalNotes = z
  .string()
  .max(2000)
  .optional()
  .nullable()
  .transform((v) => (v?.trim() ? v.trim() : null))

const optionalQuantity = z.preprocess((value) => {
  if (value === '' || value === null || value === undefined) return null
  const num = Number(value)
  return Number.isNaN(num) ? value : num
}, z.number().min(0).nullable().optional())

/**
 * Draft-friendly schema. Backend remains the authority for finalize / quantity rules.
 * Receiver name and delivery status are required only at finalize time.
 */
export const transportPodFormSchema = z.object({
  receiver_name: optionalReceiverName,
  receiver_phone: optionalNullableString,
  receiver_job_title: optionalNullableString,
  delivered_at: z.string().optional().nullable(),
  delivery_status: z.enum(['delivered', 'partial', 'rejected']),
  delivered_quantity: optionalQuantity,
  shortage_quantity: optionalQuantity,
  damaged_quantity: optionalQuantity,
  notes: optionalNotes,
})

export type TransportPodFormInput = z.input<typeof transportPodFormSchema>
export type TransportPodFormValues = z.output<typeof transportPodFormSchema>
