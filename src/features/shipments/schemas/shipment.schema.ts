import { z } from 'zod'

export const containerItemSchema = z.object({
  id: z.number().optional(),
  container_number: z
    .string()
    .max(11, 'رقم الحاوية يجب ألا يتجاوز 11 حرفاً'),
  goods_type: z.string().optional(),
  weight_kg: z.number().optional(),
  quantity: z.number().optional(),
  from_city: z.string().optional(),
  to_city: z.string().optional(),
  temperature: z.number().optional(),
  status: z.number().min(0).max(4).optional(),
  vehicle_info: z.string().optional(),
  driver_id: z.number().optional(),
})

export const shipmentSchema = z.object({
  transaction_number: z.string().min(1, 'رقم المعاملة مطلوب'),
  transaction_type: z.number().min(0).max(2),
  shipment_type: z.number().min(0).max(2),
  cargo_type: z.number().min(0).max(4),
  transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'تاريخ غير صالح'),
  transaction_date_hijri: z.string().min(1, 'تاريخ المعاملة الهجري مطلوب'),

  port_of_loading_id: z.number().min(1, 'ميناء التحميل مطلوب'),
  port_of_entry_id: z.number().min(1, 'ميناء الوصول مطلوب'),
  terminal_id: z.number().min(1).optional(),

  bl_number: z.string().min(1, 'رقم البوليصة مطلوب'),
  bayan_number: z.string().optional(),
  bayan_date_gregorian: z.string().optional(),
  bayan_date_hijri: z.string().optional(),

  expected_arrival_date: z.string().optional(),
  shipping_date: z.string().optional(),
  do_expiry_date: z.string().optional(),

  client_id: z.number().min(1, 'العميل مطلوب'),
  sub_client_id: z.number().int().positive().nullable().optional(),
  agent_id: z.number().min(1).optional(),
  shipping_line_id: z.number().min(1).optional(),

  gross_weight: z.number({ error: 'الوزن الإجمالي مطلوب' }).min(0, 'الوزن الإجمالي مطلوب'),
  volume_cbm: z.number({ error: 'الحجم مطلوب' }).min(0, 'الحجم مطلوب'),
  containers_count: z.number({ error: 'عدد الحاويات مطلوب' }).min(1, 'عدد الحاويات مطلوب'),
  package_count: z.number().min(0).optional(),

  shipment_status_id: z.number().min(1).optional(),
  shipment_status: z.number().min(0).max(5).optional(),
  clearance_status_id: z.number().min(1).optional(),
  vessel_status_id: z.number().min(1).optional(),

  customs_payment_status: z.number().min(0).max(2),
  free_days: z.number().min(0).optional(),

  notes: z.string().optional(),
  assigned_to: z.number().min(1).optional(),
  containers: z.array(containerItemSchema).optional(),
})

export type ShipmentFormData = z.infer<typeof shipmentSchema>
export type ContainerItemData = z.infer<typeof containerItemSchema>
/** @deprecated Use ShipmentFormData */
export type ShipmentInput = ShipmentFormData

// ── Standalone container schema (detail tab) ──────────────────────────────────

export const containerSchema = containerItemSchema.extend({
  container_number: z
    .string()
    .min(1, 'رقم الحاوية مطلوب')
    .max(11, 'رقم الحاوية يجب ألا يتجاوز 11 حرفاً'),
})

export type ContainerInput = z.infer<typeof containerSchema>

// ── Status log schema ─────────────────────────────────────────────────────────

export const statusLogSchema = z.object({
  status_type: z.string().min(1, 'نوع الحالة مطلوب'),
  status_id: z.number({ error: 'الحالة مطلوبة' }).int().positive('الحالة مطلوبة'),
  notes: z.string().optional(),
})

export type StatusLogInput = z.infer<typeof statusLogSchema>
