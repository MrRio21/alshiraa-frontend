import type {
  CargoForm,
  OperationType,
  ShipmentContainerStatus,
  ShipmentLifecycleStatus,
  ShipmentMode,
  ShipmentStage,
} from '../types/shipment.type'
import { getDateLocale } from '@/i18n/locale'

export const OPERATION_TYPE_LABELS: Record<OperationType, string> = {
  import: 'استيراد',
  export: 'تصدير',
  transit: 'عبور',
}

export const SHIPMENT_MODE_LABELS: Record<ShipmentMode, string> = {
  sea: 'بحري',
  air: 'جوي',
  land: 'بري',
}

export const CARGO_FORM_LABELS: Record<CargoForm, string> = {
  container: 'حاويات',
  bulk: 'فرط',
  general_cargo: 'بضاعة عامة',
  air_cargo: 'شحن جوي',
  land_cargo: 'شحن بري',
}

export const HOUSE_BL_LABEL = 'H B/L'

export function showsHouseBl(cargoForm: string | null | undefined): boolean {
  return cargoForm === 'bulk'
}

export const STAGE_LABELS: Record<ShipmentStage, string> = {
  operation: 'التشغيل',
  entry: 'الإدخال',
  follow_up: 'المتابعة',
  transport: 'النقل',
  yard: 'الساحة',
  closure: 'جاهزة للحسابات',
  closed: 'مغلقة',
  settled: 'مسوّاة',
  cancelled: 'ملغاة',
}

export const LIFECYCLE_LABELS: Record<ShipmentLifecycleStatus, string> = {
  open: 'مفتوحة',
  closed: 'مغلقة',
  cancelled: 'ملغاة',
}

export const CONTAINER_STATUS_LABELS: Record<ShipmentContainerStatus, string> = {
  registered: 'مسجّلة',
  at_port: 'في الميناء',
  loaded: 'محمّلة',
  with_customer: 'لدى العميل',
  empty: 'فارغة',
  returned: 'مُعادة',
  closed: 'مغلقة',
}

export const OPERATION_TYPES: OperationType[] = ['import', 'export', 'transit']
export const SHIPMENT_MODES: ShipmentMode[] = ['sea', 'air', 'land']
export const CARGO_FORMS: CargoForm[] = [
  'container',
  'bulk',
  'general_cargo',
  'air_cargo',
  'land_cargo',
]
export const CONTAINER_STATUSES: ShipmentContainerStatus[] = [
  'registered',
  'at_port',
  'loaded',
  'with_customer',
  'empty',
  'returned',
  'closed',
]

export function formatShipmentNumber(shipment: {
  transaction_number?: string | null
  id: number
}): string {
  return shipment.transaction_number || `#${shipment.id}`
}

export function formatQty(value: number | string | null | undefined): string {
  if (value == null || value === '') return '—'
  const n = typeof value === 'string' ? Number(value) : value
  if (Number.isNaN(n)) return String(value)
  return n.toLocaleString(getDateLocale())
}

export const OPERATION_TYPE_COLORS: Record<
  OperationType,
  { bg: string; text: string; label: string }
> = {
  import: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'استيراد' },
  export: { bg: 'bg-green-100', text: 'text-green-800', label: 'تصدير' },
  transit: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'عبور' },
}

export const SHIPMENT_MODE_COLORS: Record<
  ShipmentMode,
  { bg: string; text: string; label: string }
> = {
  sea: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'بحري' },
  land: { bg: 'bg-green-100', text: 'text-green-800', label: 'بري' },
  air: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'جوي' },
}

export const STAGE_COLORS: Record<ShipmentStage, { bg: string; text: string }> = {
  operation: { bg: 'bg-slate-100', text: 'text-slate-800' },
  entry: { bg: 'bg-blue-100', text: 'text-blue-800' },
  follow_up: { bg: 'bg-indigo-100', text: 'text-indigo-800' },
  transport: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
  yard: { bg: 'bg-amber-100', text: 'text-amber-800' },
  closure: { bg: 'bg-teal-100', text: 'text-teal-800' },
  closed: { bg: 'bg-slate-100', text: 'text-slate-800' },
  settled: { bg: 'bg-emerald-100', text: 'text-emerald-800' },
  cancelled: { bg: 'bg-red-100', text: 'text-red-800' },
}

/** Arabic name of the shipment's port of entry (falls back to English), or ''. */
export function shipmentArrivalPortName(shipment: {
  port_of_entry?: { name_ar?: string | null; name_en?: string | null; name?: string | null } | null
}): string {
  return (
    shipment.port_of_entry?.name_ar?.trim() ||
    shipment.port_of_entry?.name_en?.trim() ||
    shipment.port_of_entry?.name?.trim() ||
    ''
  )
}
