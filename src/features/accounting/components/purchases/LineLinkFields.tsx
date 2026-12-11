import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'
import { useAccountingShipment, useAccountingShipments } from '../../hooks/useShipmentServices'
import { tripLabel } from '../tripLabel'

interface LineLinkFieldsProps {
  shipmentId: number | null
  shipmentLabel: string | null
  tripId: number | null
  onChange: (link: { shipmentId: number | null; shipmentLabel: string | null; tripId: number | null }) => void
}

/** Optional shipment (search by number) and one of its trips, for a supplier line. */
export function LineLinkFields({ shipmentId, shipmentLabel, tripId, onChange }: LineLinkFieldsProps) {
  const [search, setSearch] = useState('')
  const { data: found } = useAccountingShipments({ page: 1, per_page: 8, search: search || undefined })
  const { data: detail } = useAccountingShipment(shipmentId ?? 0)
  const shipments = search.trim() ? getPaginatedItems(found) : []

  if (shipmentId) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-slate-100 px-2 py-1 font-mono">{shipmentLabel}</span>
        <select
          aria-label={t('الرحلة')}
          className="input h-8 text-xs"
          value={tripId ?? ''}
          onChange={(event) => onChange({ shipmentId, shipmentLabel, tripId: event.target.value ? Number(event.target.value) : null })}
        >
          <option value="">{t('— بدون رحلة —')}</option>
          {(detail?.trips ?? []).map((trip) => (
            <option key={trip.id} value={trip.id}>{tripLabel(trip)}</option>
          ))}
        </select>
        <button type="button" className="text-red-600 hover:underline" onClick={() => onChange({ shipmentId: null, shipmentLabel: null, tripId: null })}>
          {t('إزالة الربط')}
        </button>
      </div>
    )
  }

  return (
    <div className="relative">
      <Input className="h-8 text-xs" placeholder={t('ربط بشحنة (اختياري): رقم الشحنة...')} value={search} onChange={(event) => setSearch(event.target.value)} />
      {shipments.length > 0 ? (
        <div className="absolute z-10 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow">
          {shipments.map((shipment) => (
            <button
              key={shipment.id}
              type="button"
              className="block w-full px-3 py-1.5 text-start text-xs hover:bg-slate-50"
              onClick={() => {
                setSearch('')
                onChange({ shipmentId: shipment.id, shipmentLabel: shipment.transaction_number, tripId: null })
              }}
            >
              <span className="font-mono">{shipment.transaction_number}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
