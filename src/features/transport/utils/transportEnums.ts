type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'
import { EntityStatus } from '@/features/master-data/types'
import {
  TransportDriverStatus,
  TransportDriverType,
} from '../types/transportDriver.types'
import {
  TransportVehicleCategory,
  TransportVehicleOwnershipType,
  TransportVehicleStatus,
} from '../types/transportVehicle.types'
import { TransportLocationType } from '../types/transportLocation.types'

// ── Carrier & Location binary status ─────────────────────────────────────────

export const TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع الحالات' },
  { value: 'active', label: 'نشط' },
  { value: 'inactive', label: 'غير نشط' },
] as const

export function getTransportEntityStatusLabel(status: EntityStatus): string {
  return status === EntityStatus.Active ? 'نشط' : 'غير نشط'
}

export function getTransportEntityStatusVariant(status: EntityStatus): BadgeVariant {
  return status === EntityStatus.Active ? 'success' : 'danger'
}

// ── Driver ────────────────────────────────────────────────────────────────────

export const TRANSPORT_DRIVER_TYPE_OPTIONS = [
  { value: TransportDriverType.Company, label: 'سائق الشركة' },
  { value: TransportDriverType.ExternalCarrier, label: 'سائق ناقل خارجي' },
] as const

export const TRANSPORT_DRIVER_STATUS_OPTIONS = [
  { value: TransportDriverStatus.Inactive, label: 'غير نشط' },
  { value: TransportDriverStatus.Available, label: 'متاح' },
  { value: TransportDriverStatus.OnTrip, label: 'في رحلة' },
  { value: TransportDriverStatus.Suspended, label: 'موقوف' },
  { value: TransportDriverStatus.Leave, label: 'إجازة' },
] as const

export const TRANSPORT_DRIVER_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع الحالات' },
  ...TRANSPORT_DRIVER_STATUS_OPTIONS.map((o) => ({ value: String(o.value), label: o.label })),
] as const

export function getTransportDriverTypeLabel(type: TransportDriverType): string {
  return TRANSPORT_DRIVER_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? `#${type}`
}

export function getTransportDriverStatusLabel(status: TransportDriverStatus): string {
  return TRANSPORT_DRIVER_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? `#${status}`
}

export function getTransportDriverStatusVariant(status: TransportDriverStatus): BadgeVariant {
  switch (status) {
    case TransportDriverStatus.Available:
      return 'success'
    case TransportDriverStatus.OnTrip:
      return 'info'
    case TransportDriverStatus.Leave:
      return 'warning'
    case TransportDriverStatus.Suspended:
      return 'danger'
    default:
      return 'neutral'
  }
}

export function driverRequiresCarrier(driverType: TransportDriverType): boolean {
  return driverType === TransportDriverType.ExternalCarrier
}

// ── Vehicle ───────────────────────────────────────────────────────────────────

export const TRANSPORT_VEHICLE_CATEGORY_OPTIONS = [
  { value: TransportVehicleCategory.Truck, label: 'شاحنة' },
  { value: TransportVehicleCategory.Trailer, label: 'مقطورة' },
  { value: TransportVehicleCategory.Pickup, label: 'بيك أب' },
  { value: TransportVehicleCategory.Other, label: 'أخرى' },
] as const

export const TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS = [
  { value: TransportVehicleOwnershipType.Company, label: 'ملك الشركة' },
  { value: TransportVehicleOwnershipType.ExternalCarrier, label: 'ناقل خارجي' },
  { value: TransportVehicleOwnershipType.Rented, label: 'مؤجرة' },
] as const

export const TRANSPORT_VEHICLE_STATUS_OPTIONS = [
  { value: TransportVehicleStatus.Inactive, label: 'غير نشط' },
  { value: TransportVehicleStatus.Available, label: 'متاح' },
  { value: TransportVehicleStatus.OnTrip, label: 'في رحلة' },
  { value: TransportVehicleStatus.Maintenance, label: 'صيانة' },
  { value: TransportVehicleStatus.Suspended, label: 'موقوف' },
] as const

export const TRANSPORT_VEHICLE_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع الحالات' },
  ...TRANSPORT_VEHICLE_STATUS_OPTIONS.map((o) => ({ value: String(o.value), label: o.label })),
] as const

export function getTransportVehicleCategoryLabel(category: TransportVehicleCategory): string {
  return TRANSPORT_VEHICLE_CATEGORY_OPTIONS.find((o) => o.value === category)?.label ?? `#${category}`
}

export function getTransportVehicleOwnershipLabel(type: TransportVehicleOwnershipType): string {
  return TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS.find((o) => o.value === type)?.label ?? `#${type}`
}

export function getTransportVehicleStatusLabel(status: TransportVehicleStatus): string {
  return TRANSPORT_VEHICLE_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? `#${status}`
}

export function getTransportVehicleStatusVariant(status: TransportVehicleStatus): BadgeVariant {
  switch (status) {
    case TransportVehicleStatus.Available:
      return 'success'
    case TransportVehicleStatus.OnTrip:
      return 'info'
    case TransportVehicleStatus.Maintenance:
      return 'warning'
    case TransportVehicleStatus.Suspended:
      return 'danger'
    default:
      return 'neutral'
  }
}

export function vehicleRequiresCarrier(ownershipType: TransportVehicleOwnershipType): boolean {
  return ownershipType === TransportVehicleOwnershipType.ExternalCarrier
}

export function vehicleAllowsOptionalCarrier(
  ownershipType: TransportVehicleOwnershipType
): boolean {
  return ownershipType === TransportVehicleOwnershipType.Rented
}

export function vehicleIsTrailer(category: TransportVehicleCategory): boolean {
  return category === TransportVehicleCategory.Trailer
}

export function formatVehiclePlate(vehicle: {
  plate_display?: string | null
  plate_number?: string | null
  plate_letters_en?: string | null
  plate_letters_ar?: string | null
}): string {
  if (vehicle.plate_display) return vehicle.plate_display
  const number = vehicle.plate_number ?? ''
  const letters = vehicle.plate_letters_en || vehicle.plate_letters_ar || ''
  return [number, letters].filter(Boolean).join(' ') || '—'
}

// ── Location ──────────────────────────────────────────────────────────────────

export const TRANSPORT_LOCATION_TYPE_OPTIONS = [
  { value: TransportLocationType.Port, label: 'ميناء' },
  { value: TransportLocationType.Terminal, label: 'محطة' },
  { value: TransportLocationType.Warehouse, label: 'مستودع' },
  { value: TransportLocationType.Client, label: 'عميل' },
  { value: TransportLocationType.Yard, label: 'ساحة' },
  { value: TransportLocationType.Other, label: 'أخرى' },
] as const

export function getTransportLocationTypeLabel(type: TransportLocationType): string {
  return TRANSPORT_LOCATION_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? `#${type}`
}

export function locationTypeUsesClient(type: TransportLocationType): boolean {
  return type === TransportLocationType.Client
}
