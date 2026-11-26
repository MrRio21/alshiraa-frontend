import type {
  TransportWorkQueueContainer,
  TransportWorkQueueItem,
} from '../types/transportWorkQueue.type'
import { t } from '@/i18n/t'

export type Named = { name_ar?: string | null; name_en?: string | null; name?: string | null } | null | undefined

export function nameOf(entity: Named): string | null {
  return entity?.name_ar?.trim() || entity?.name_en?.trim() || entity?.name?.trim() || null
}

/** Pickup exactly as recorded at intake: the shipment port, a yard, or a city. */
export function shipmentPickupLabel(item: TransportWorkQueueItem): { place: string; detail: string | null } {
  const delivery = item.delivery
  const city = nameOf(delivery.pickup_city)
  if (item.port_of_entry_id || delivery.pickup_place_type === 'port') {
    return { place: nameOf(item.port_of_entry) ?? t('ميناء الشحنة'), detail: city }
  }
  if (delivery.pickup_place_type === 'yard') {
    return { place: nameOf(delivery.pickup_yard) ?? t('ساحة'), detail: city }
  }
  return { place: city ?? '—', detail: null }
}

export function containerPickupLabel(container: TransportWorkQueueContainer): string {
  if (container.pickup_place_type === 'yard') {
    return nameOf(container.pickup_yard) ?? nameOf(container.pickup_city) ?? t('ساحة')
  }
  return nameOf(container.pickup_city) ?? '—'
}
