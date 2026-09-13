import type { LucideIcon } from 'lucide-react'
import { Plane, Ship, Truck } from 'lucide-react'
import type { PortType } from '../types/port.type'
import { t } from '@/i18n/t'


export type PortFacilityType = PortType

const LABELS: Record<PortType, string> = {
  sea: 'بحري',
  air: 'جوي',
  land: 'بري',
}

export function getPortFacilityType(port: {
  port_type?: PortType | null
  name_ar?: string
  name_en?: string | null
  code?: string
}): PortFacilityType {
  if (port.port_type === 'sea' || port.port_type === 'air' || port.port_type === 'land') {
    return port.port_type
  }
  const haystack = `${port.name_ar ?? ''} ${port.name_en ?? ''} ${port.code ?? ''}`.toLowerCase()
  if (/مطار|airport|aviation|طيران|\bair\b/.test(haystack)) return 'air'
  if (/بري|land|border|منفذ/.test(haystack)) return 'land'
  return 'sea'
}

export function getPortFacilityIcon(type: PortFacilityType): LucideIcon {
  if (type === 'air') return Plane
  if (type === 'land') return Truck
  return Ship
}

export function getPortFacilityLabel(type: PortFacilityType): string {
  return t(LABELS[type]) ?? type
}
