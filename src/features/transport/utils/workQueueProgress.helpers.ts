import type { TransportOrder, TransportOrderContainer } from '../types/transportOrder.type'
import type { TransportContainerProgressSummary } from '../types/transportTripContainer.type'
import { containerProgressSummaryItems } from './containerWorkspace.helpers'
import { formatTransportCityName } from './transportOrder.helpers'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

const MIXED_DESTINATIONS_LABEL = 'وجهات متعددة'

export interface WorkQueueDestinationView {
  label: string
  mixed: boolean
  detail: string | null
}

export interface WorkQueueProgressView {
  total: number
  lines: { key: string; count: number; label: string }[]
  mixed: boolean
  compactText: string
}

type DestinationCity = {
  id?: number | null
  name_ar?: string | null
  name_en?: string | null
} | null | undefined

function shipmentDestinationLabel(city: DestinationCity): string | null {
  return city?.name_ar?.trim() || city?.name_en?.trim() || null
}

function containerDestinationKey(
  container: Pick<TransportOrderContainer, 'delivery'>
): string | null {
  const cityId = container.delivery?.city_id
  if (cityId != null && cityId > 0) return `id:${cityId}`
  const name = formatTransportCityName(container.delivery?.city)
  return name ? `name:${name}` : null
}

function containerDestinationLabel(
  container: Pick<TransportOrderContainer, 'delivery'>
): string | null {
  return formatTransportCityName(container.delivery?.city)
}

export function formatWorkQueueDestinationView(
  shipmentCity: DestinationCity,
  containers?: TransportOrderContainer[] | null
): WorkQueueDestinationView {
  const shipmentDestination = shipmentDestinationLabel(shipmentCity)

  const known = (containers ?? []).map((container) => ({
    key: containerDestinationKey(container),
    label: containerDestinationLabel(container),
  }))
  const withCity = known.filter((row) => row.key)

  if (withCity.length === 0) {
    return {
      label: shipmentDestination || '—',
      mixed: false,
      detail: null,
    }
  }

  const uniqueKeys = [...new Set(withCity.map((row) => row.key as string))]
  if (uniqueKeys.length === 1) {
    const label =
      withCity.find((row) => row.label)?.label || shipmentDestination || '—'
    return { label, mixed: false, detail: null }
  }

  const names = [
    ...new Set(withCity.map((row) => row.label).filter((name): name is string => Boolean(name))),
  ]
  return {
    label: t(MIXED_DESTINATIONS_LABEL),
    mixed: true,
    detail: names.length > 0 ? names.join(' · ') : null,
  }
}

function compactProgressLabel(key: string, fullLabel: string): string {
  switch (key) {
    case 'delivered':
      return t('تم التسليم')
    case 'completed':
      return t('مكتملة')
    case 'at_yard':
      return t('في الساحة')
    case 'moving':
      return t('في الطريق')
    case 'planned':
      return t('جاهزة')
    case 'unplanned':
      return t('بانتظار التجهيز')
    default:
      return fullLabel
  }
}

export function formatWorkQueueProgressView(
  summary?: TransportContainerProgressSummary | null,
  fallbackCount = 0
): WorkQueueProgressView {
  const total = summary?.total_containers ?? fallbackCount
  const items = containerProgressSummaryItems(summary ?? undefined).map((item) => ({
    ...item,
    label: compactProgressLabel(item.key, item.label),
  }))
  const mixed = items.length > 1
  const countLabel =
    total <= 0
      ? '—'
      : total === 1
        ? t('1 حاوية')
        : `${total.toLocaleString(getDateLocale())} حاويات`
  const breakdown = items.map((item) => `${item.count} ${item.label}`).join(' · ')
  return {
    total,
    lines: items,
    mixed,
    compactText: breakdown ? `${countLabel} — ${breakdown}` : countLabel,
  }
}

export function workQueueProgressCountsAreConsistent(
  summary: TransportContainerProgressSummary
): boolean {
  const planned = (summary.planned_containers ?? 0) + (summary.assigned_containers ?? 0)
  const counted =
    (summary.unplanned_containers ?? 0) +
    planned +
    (summary.moving_containers ?? 0) +
    (summary.at_yard_containers ?? 0) +
    (summary.delivered_containers ?? 0) +
    (summary.completed_containers ?? 0)
  return counted === (summary.total_containers ?? 0)
}

export function orderHasMixedContainerDestinations(order?: TransportOrder | null): boolean {
  if (!order?.containers?.length) return false
  return formatWorkQueueDestinationView(order.delivery_city, order.containers).mixed
}
