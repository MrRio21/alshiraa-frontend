import { z } from 'zod'
import { t } from '@/i18n/t'

export const shipmentContainerSchema = z.object({
  id: z.number().int().positive().optional(),
  container_number: z
    .string()
    .trim()
    .min(1, 'رقم الحاوية مطلوب')
    .max(50, 'رقم الحاوية يجب ألا يتجاوز 50 حرفاً'),
  container_size: z.string().max(20).optional().nullable(),
  container_type: z.string().max(50).optional().nullable(),
  seal_number: z.string().max(100).optional().nullable(),
  gross_weight: z.number().min(0).nullable().optional(),
  free_days: z.number().int().min(0).nullable().optional(),
  last_free_day: z.string().optional().nullable(),
  return_due_at: z.string().optional().nullable(),
  current_status: z
    .enum([
      'registered',
      'at_port',
      'loaded',
      'with_customer',
      'empty',
      'returned',
      'closed',
    ])
    .optional(),
  notes: z.string().optional().nullable(),
})

export type ShipmentContainerFormInput = z.infer<typeof shipmentContainerSchema>
/** @deprecated */
export type ContainerInput = ShipmentContainerFormInput
/** @deprecated */
export const containerSchema = shipmentContainerSchema
/** @deprecated */
export const containerItemSchema = shipmentContainerSchema
export type ContainerItemData = z.infer<typeof containerItemSchema>

export const shipmentSchema = z
  .object({
    transaction_number: z
      .string()
      .min(1, 'رقم المعاملة مطلوب')
      .max(100, 'رقم المعاملة يجب ألا يتجاوز 100 حرف'),
    client_id: z.number().int().positive('العميل مطلوب'),
    sub_client_id: z.number().int().positive().nullable().optional(),
    operation_type: z.enum(['import', 'export', 'transit']),
    shipment_mode: z.enum(['sea', 'air', 'land']),
    cargo_form: z.enum([
      'container',
      'bulk',
      'general_cargo',
      'air_cargo',
      'land_cargo',
    ]),
    bl_number: z
      .string()
      .trim()
      .min(1, 'رقم البوليصة (B/L) مطلوب')
      .max(100, 'رقم البوليصة يجب ألا يتجاوز 100 حرف'),
    secondary_bl_number: z
      .string()
      .trim()
      .max(100, 'H B/L يجب ألا يتجاوز 100 حرف')
      .optional()
      .nullable(),
    transaction_date: z.string().optional().nullable(),
    port_of_loading_id: z.number().int().positive().nullable().optional(),
    port_of_entry_id: z.number().int().positive().nullable().optional(),
    terminal_id: z.number().int().positive().nullable().optional(),
    supplier_id: z.number().int().positive().nullable().optional(),
    freight_forwarder_id: z.number().int().positive().nullable().optional(),
    agent_id: z.number().int().positive().nullable().optional(),
    broker_id: z.number().int().positive().nullable().optional(),
    operation_assignee_id: z.number().int().positive().nullable().optional(),
    shipping_line_id: z.number().int().positive().nullable().optional(),
    gross_weight: z.number().min(0).nullable().optional(),
    net_weight: z.number().min(0).nullable().optional(),
    packages_count: z.number().int().min(0).nullable().optional(),
    containers_count: z.number().int().min(0).nullable().optional(),
    volume_cbm: z.number().min(0).nullable().optional(),
    expected_arrival_date: z.string().optional().nullable(),
    shipping_date: z.string().optional().nullable(),
    containers: z.array(shipmentContainerSchema).optional(),
  })
  .superRefine((data, ctx) => {
    const numbers = (data.containers ?? [])
      .map((c) => c.container_number.trim().toLowerCase())
      .filter(Boolean)
    const seen = new Set<string>()
    numbers.forEach((num, index) => {
      if (seen.has(num)) {
        ctx.addIssue({
          code: 'custom',
          path: ['containers', index, 'container_number'],
          message: t('رقم الحاوية مكرر داخل النموذج'),
        })
      }
      seen.add(num)
    })
  })

export type ShipmentFormInput = z.infer<typeof shipmentSchema>
/** @deprecated */
export type ShipmentFormData = ShipmentFormInput
/** @deprecated */
export type ShipmentInput = ShipmentFormInput

export const applyContractPriceSchema = z
  .object({
    client_contract_id: z.number().int().positive().nullable().optional(),
    cargo_category: z.enum(['mixed_container', 'packages', 'bulk']),
    container_count: z.number().int().min(1).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.cargo_category === 'mixed_container') {
      if (data.container_count == null || data.container_count < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['container_count'],
          message: t('عدد الحاويات مطلوب لنوع الحاويات المختلطة'),
        })
      }
    } else if (data.container_count != null) {
      ctx.addIssue({
        code: 'custom',
        path: ['container_count'],
        message: t('عدد الحاويات غير مسموح لهذا النوع'),
      })
    }
  })

export type ApplyContractPriceFormInput = z.infer<typeof applyContractPriceSchema>

/** @deprecated legacy status log — out of shipment-core scope */
export const statusLogSchema = z.object({
  status_type: z.string().min(1),
  status_id: z.number().int().positive(),
  notes: z.string().optional(),
})
export type StatusLogInput = z.infer<typeof statusLogSchema>
