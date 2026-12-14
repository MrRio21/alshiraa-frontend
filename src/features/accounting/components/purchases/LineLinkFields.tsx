import { useState } from 'react'
import { Loader2, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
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
  /** sm: compact, for invoice lines. md: full field height, for a form section. */
  size?: 'sm' | 'md'
  /** false: the shipment only (a service is picked after it). */
  withTrip?: boolean
}

/** Optional shipment (search by number) and one of its trips, for a supplier line. */
export function LineLinkFields({ shipmentId, shipmentLabel, tripId, onChange, size = 'sm', withTrip = true }: LineLinkFieldsProps) {
  const [search, setSearch] = useState('')
  const md = size === 'md'
  const { data: found, isFetching } = useAccountingShipments({ page: 1, per_page: 8, search: search || undefined })
  const { data: detail } = useAccountingShipment(withTrip ? shipmentId ?? 0 : 0)
  const shipments = search.trim() ? getPaginatedItems(found) : []

  if (shipmentId) {
    return (
      <div className={cn('flex flex-wrap items-center gap-2', md ? 'text-sm' : 'text-xs')}>
        <span className={cn('rounded bg-slate-100 font-mono', md ? 'px-3 py-2' : 'px-2 py-1')}>{shipmentLabel}</span>
        {withTrip ? (
        <select
          aria-label={t('الرحلة')}
          className={cn('input', md ? 'min-w-[16rem]' : 'h-8 text-xs')}
          value={tripId ?? ''}
          onChange={(event) => onChange({ shipmentId, shipmentLabel, tripId: event.target.value ? Number(event.target.value) : null })}
        >
          <option value="">{t('— بدون رحلة —')}</option>
          {(detail?.trips ?? []).map((trip) => (
            <option key={trip.id} value={trip.id}>{tripLabel(trip)}</option>
          ))}
        </select>
        ) : null}
        <button type="button" className="text-red-600 hover:underline" onClick={() => onChange({ shipmentId: null, shipmentLabel: null, tripId: null })}>
          {t('إزالة الربط')}
        </button>
      </div>
    )
  }

  return (
    <div className="relative">
      <Search className={cn('pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-slate-400', md ? 'h-4 w-4' : 'h-3.5 w-3.5')} />
      <Input
        className={cn('ps-8', md ? '' : 'h-8 text-xs')}
        placeholder={t('ابحث برقم الشحنة...')}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {isFetching && search.trim() ? (
        <Loader2 className="absolute end-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
      ) : null}
      {search.trim() && !isFetching && shipments.length === 0 ? (
        <div className={cn('absolute z-10 mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-500 shadow', md ? 'text-sm' : 'text-xs')}>
          {t('لا توجد شحنات')}
        </div>
      ) : null}
      {shipments.length > 0 ? (
        <div className="absolute z-10 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow">
          {shipments.map((shipment) => (
            <button
              key={shipment.id}
              type="button"
              className={cn('block w-full px-3 text-start hover:bg-slate-50', md ? 'py-2 text-sm' : 'py-1.5 text-xs')}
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
