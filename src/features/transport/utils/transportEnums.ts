type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'
import type { TransportDriverType } from '../types/transportDriver.types'
import type { TransportVehicleOwnershipType } from '../types/transportVehicle.types'
import { t } from '@/i18n/t'

// ── Active / inactive (is_active) ─────────────────────────────────────────────

export const TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'جميع الحالات' },
  { value: 'active', label: 'نشط' },
  { value: 'inactive', label: 'غير نشط' },
] as const

export function getActiveLabel(isActive: boolean): string {
  return isActive ? t('نشط') : t('غير نشط')
}

export function getActiveVariant(isActive: boolean): BadgeVariant {
  return isActive ? 'success' : 'danger'
}

// ── Driver ────────────────────────────────────────────────────────────────────

export const TRANSPORT_DRIVER_TYPE_OPTIONS = [
  { value: 'company' as const, label: 'سائق الشركة' },
  { value: 'external' as const, label: 'سائق ناقل خارجي' },
]

export function getTransportDriverTypeLabel(type: TransportDriverType | string): string {
  return t(TRANSPORT_DRIVER_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? String(type))
}

export function driverRequiresCarrier(driverType: TransportDriverType | string): boolean {
  return driverType === 'external'
}

// ── Vehicle ───────────────────────────────────────────────────────────────────

export const TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS = [
  { value: 'company' as const, label: 'ملك الشركة' },
  { value: 'external' as const, label: 'ناقل خارجي' },
]

export function getTransportVehicleOwnershipLabel(
  type: TransportVehicleOwnershipType | string
): string {
  return t(TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS.find((o) => o.value === type)?.label ?? String(type))
}

export function vehicleRequiresCarrier(
  ownershipType: TransportVehicleOwnershipType | string
): boolean {
  return ownershipType === 'external'
}

export function formatVehiclePlate(vehicle: {
  plate_number?: string | null
  plate_type?: string | null
}): string {
  const number = vehicle.plate_number ?? ''
  const type = vehicle.plate_type ?? ''
  return [number, type].filter(Boolean).join(' — ') || '—'
}

export function formatVehicleDefaultDriverName(driver?: {
  name?: string | null
  name_ar?: string | null
} | null): string {
  const name = driver?.name_ar?.trim() || driver?.name?.trim()
  return name || t('غير محدد')
}
