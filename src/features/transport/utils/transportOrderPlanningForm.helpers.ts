import { t } from '@/i18n/t'

export type PlanningSourceKind = 'shipment' | 'port' | 'location' | 'edited' | null

export function planningSourceKind(
  current: string | number | null | undefined,
  original: string | number | null | undefined,
  hasOriginal: boolean,
  from: 'shipment' | 'port' | 'location'
): PlanningSourceKind {
  if (!hasOriginal) return current ? 'edited' : null
  if (current === original) return from
  if (current) return 'edited'
  return null
}

export function getPlanningRouteSummary(
  pickupReady: boolean,
  deliveryReady: boolean,
  pickupName: string | null,
  deliveryName: string | null
): { complete: boolean; text: string } {
  if (pickupReady && deliveryReady) {
    if (pickupName && deliveryName) {
      return { complete: true, text: `${pickupName} → ${deliveryName}` }
    }
    return { complete: true, text: `${pickupName ?? t('الاستلام')} → ${deliveryName ?? t('التسليم')}` }
  }
  if (pickupReady) return { complete: false, text: t('حدد مدينة التسليم') }
  if (deliveryReady) return { complete: false, text: t('حدد مدينة الاستلام') }
  return { complete: false, text: t('حدد مدينة الاستلام والتسليم') }
}

export function resolvePlanningCityName(
  id: number,
  cities: Array<{
    id: number
    name?: string | null
    name_ar?: string | null
    name_en?: string | null
  }>,
  fallbacks: Array<{ id: number; name: string } | null | undefined>
): string | null {
  if (!(id > 0)) return null
  for (const fallback of fallbacks) {
    if (fallback?.id === id && fallback.name.trim()) return fallback.name.trim()
  }
  const city = cities.find((entry) => entry.id === id)
  if (!city) return null
  return city.name_ar?.trim() || city.name?.trim() || city.name_en?.trim() || null
}
