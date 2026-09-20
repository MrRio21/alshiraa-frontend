import { localizedName } from '@/i18n/locale'
import type { ShipmentExtraService } from '../types/shipmentExtraService.type'

export function extraServiceDisplayName(service: {
  name?: string | null
  extra_service_type?: ShipmentExtraService['extra_service_type']
} | null | undefined): string {
  if (!service) return '—'
  const fromType = localizedName(service.extra_service_type)
  if (fromType && fromType !== '—') return fromType
  return service.name?.trim() || '—'
}
