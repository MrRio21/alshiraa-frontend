import { z } from 'zod'
import type { YardCargoType, YardContainerLoad } from '@/features/yards/types/yardMap.type'
import { ENTRY_TYPES } from '../types/yardEntry.type'

const optionalText = (max: number) => z.string().max(max).optional().or(z.literal(''))
const optionalId = z.number().int().positive().nullable().optional()
const optionalAmount = z.number().nonnegative().nullable().optional()

const CARGO_TYPES: YardCargoType[] = ['container', 'parcels', 'tank']
const CONTAINER_LOADS: YardContainerLoad[] = ['full', 'empty']

/** Of an unregistered client, all of them (the server asks the same). */
const PERSON_REQUIRED = [
  ['driver_name', 'اكتب اسم العميل'],
  ['driver_phone', 'اكتب رقم الهاتف'],
  ['driver_id_number', 'اكتب رقم الهوية'],
] as const

export const yardEntrySchema = z.object({
  /** Of the form only: a person's details are kept in the driver fields. */
  owner_type: z.enum(['client', 'person']).optional(),
  entry_reference_number: optionalText(100),
  entry_type: z.enum(ENTRY_TYPES),
  yard_id: z.number().int().positive('الساحة مطلوبة').optional(),
  yard_slot_id: z.number().int().positive().nullable().optional(),
  cargo_type: z.enum(CARGO_TYPES).nullable().optional(),
  container_number: optionalText(50),
  container_type_id: optionalId,
  container_load: z.enum(CONTAINER_LOADS).nullable().optional(),
  bayan_number: optionalText(100),
  client_id: optionalId,
  shipment_id: optionalId,
  shipment_container_id: optionalId,
  transport_order_id: optionalId,
  external_reference: optionalText(150),
  external_customer_name: optionalText(255),
  item_description: optionalText(2000),
  goods_description: optionalText(2000),
  entered_at: z.string().optional(),
  expected_exit_at: optionalText(40),
  weight_kg: optionalAmount,
  volume_cbm: optionalAmount,
  packages_count: z.number().int().nonnegative().nullable().optional(),
  seal_number: optionalText(100),
  driver_name: optionalText(255),
  driver_phone: optionalText(50),
  driver_id_number: optionalText(50),
  vehicle_plate: optionalText(50),
  transport_notice_number: optionalText(100),
  condition_status: z.number().int().nullable().optional(),
  inspection_notes: optionalText(2000),
  storage_type: z.number().int().nullable().optional(),
  pricing_basis: z.number().int().nullable().optional(),
  price: optionalAmount,
  grace_period_hours: z.number().int().nonnegative().nullable().optional(),
  is_hazardous: z.boolean().optional(),
  is_refrigerated: z.boolean().optional(),
  needs_special_handling: z.boolean().optional(),
  special_instructions: optionalText(2000),
  scanned_by_device: optionalText(100),
  free_days: z.number().int().nonnegative().optional(),
  condition_on_entry: optionalText(500),
  notes: optionalText(2000),
  correction_reason: optionalText(500),
}).superRefine((data, ctx) => {
  if (data.owner_type !== 'person') {
    // Without one nobody can be invoiced (the server refuses it too).
    if (!data.client_id) ctx.addIssue({ code: 'custom', path: ['client_id'], message: 'اختر العميل، أو سجّل بيانات عميل نقدي غير مسجل' })
    return
  }
  for (const [field, message] of PERSON_REQUIRED) {
    if (!data[field]?.trim()) ctx.addIssue({ code: 'custom', path: [field], message })
  }
})

export type YardEntryFormInput = z.infer<typeof yardEntrySchema>
