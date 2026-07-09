import type { LucideIcon } from 'lucide-react'
import { Plane, Ship } from 'lucide-react'

export type PortFacilityType = 'sea' | 'air'

/** يحدد نوع المرفق (ميناء بحري / مطار) من الاسم أو الكود — لا يوجد حقل type في الـ API حالياً */
export function getPortFacilityType(port: {
  name_ar: string
  name_en?: string | null
  code: string
}): PortFacilityType {
  const haystack = `${port.name_ar} ${port.name_en ?? ''} ${port.code}`.toLowerCase()
  if (/مطار|airport|aviation|طيران|طائرة|flight|\bair\b/.test(haystack)) {
    return 'air'
  }
  return 'sea'
}

export function getPortFacilityIcon(type: PortFacilityType): LucideIcon {
  return type === 'air' ? Plane : Ship
}

export function getPortFacilityLabel(type: PortFacilityType): string {
  return type === 'air' ? 'مطار' : 'ميناء'
}
