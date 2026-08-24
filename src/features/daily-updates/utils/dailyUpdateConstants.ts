import type { DailyUpdateDoStatus, DailyUpdateFilterState } from '../types/dailyUpdate.type'

export const CUSTOMS_PAYMENT_STATUS_BADGES: Record<
  number,
  { bg: string; text: string; label: string }
> = {
  0: { bg: 'bg-red-100', text: 'text-red-700', label: 'غير مسدد' },
  1: { bg: 'bg-orange-100', text: 'text-orange-700', label: 'مسدد جزئيًا' },
  2: { bg: 'bg-green-100', text: 'text-green-700', label: 'مسدد' },
}

export const DELIVERY_ORDER_STATUS_BADGES: Record<
  number,
  { bg: string; text: string; label: string }
> = {
  0: { bg: 'bg-orange-100', text: 'text-orange-700', label: 'غير مربوط' },
  1: { bg: 'bg-teal-100', text: 'text-teal-700', label: 'مربوط' },
}

export function deliveryOrderStatusBadge(value: DailyUpdateDoStatus | null | undefined) {
  const linked = value === 'linked' || value === 1 || value === '1'
  return DELIVERY_ORDER_STATUS_BADGES[linked ? 1 : 0]
}

export function formatDailyUpdateDate(date: string | null | undefined): string {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('ar-SA')
}

export function resolveIntermediaryName(
  agent?: { name_ar?: string; name_en?: string | null } | null,
  freightForwarder?: { name_ar?: string; name_en?: string | null } | null
): string {
  if (agent?.name_ar) return agent.name_ar
  if (agent?.name_en) return agent.name_en
  if (freightForwarder?.name_ar) return freightForwarder.name_ar
  if (freightForwarder?.name_en) return freightForwarder.name_en
  return '—'
}

export function resolveLookupName(
  status?: { name_ar?: string; name_en?: string | null; name?: string } | null
): string {
  if (!status) return '—'
  return status.name_ar ?? status.name_en ?? status.name ?? '—'
}

export function resolveClientName(
  client?: { name_ar?: string; name_en?: string | null; name?: string } | null
): string {
  if (!client) return '—'
  return client.name_ar ?? client.name ?? client.name_en ?? '—'
}

export function countActiveFilters(filters: DailyUpdateFilterState): number {
  return Object.values(filters).filter(Boolean).length
}
