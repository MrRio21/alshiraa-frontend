import { formatDate } from '@/lib/formatDate'
import { useMemo, useState } from 'react'
import { formatAmount } from '../shared/formatAmount'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useBillableTrips } from '../../hooks/usePurchaseInvoices'
import type { BillableTrip } from '../../types/purchaseInvoice.type'

interface TripPickerDialogProps {
  open: boolean
  carrierId: number
  /** Trips already on the invoice (hidden from the list). */
  excludeIds: number[]
  onClose: () => void
  onPick: (trips: BillableTrip[]) => void
}

/** The carrier's unbilled trips (any shipments): pick one, several or all. */
export function TripPickerDialog({ open, carrierId, excludeIds, onClose, onPick }: TripPickerDialogProps) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const { data = [], isLoading, error } = useBillableTrips(
    { carrier_id: carrierId, from: from || undefined, to: to || undefined, search: search || undefined },
    open,
  )
  const trips = useMemo(() => data.filter((trip) => !excludeIds.includes(trip.id)), [data, excludeIds])
  const allSelected = trips.length > 0 && trips.every((trip) => selected.has(trip.id))

  const toggle = (id: number) =>
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const close = () => {
    setSelected(new Set())
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(value) => !value && close()}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>{t('اختيار رحلات الناقل')}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          <Input aria-label={t('من تاريخ')} type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          <Input aria-label={t('إلى تاريخ')} type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          <Input placeholder={t('رقم الرحلة أو الشحنة...')} value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>

        <div className="max-h-[55vh] overflow-auto rounded-lg border border-slate-200">
          {isLoading ? (
            <Loader2 className="mx-auto my-8 h-6 w-6 animate-spin text-slate-400" />
          ) : error ? (
            <p className="p-4 text-sm text-red-500">{t('تعذر تحميل الرحلات')}</p>
          ) : trips.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">{t('لا توجد رحلات غير مفوترة لهذا الناقل')}</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="p-2 text-start">
                    <input
                      type="checkbox"
                      aria-label={t('تحديد الكل')}
                      checked={allSelected}
                      onChange={() => setSelected(allSelected ? new Set() : new Set(trips.map((trip) => trip.id)))}
                    />
                  </th>
                  <th className="p-2 text-start">{t('الرحلة')}</th>
                  <th className="p-2 text-start">{t('التاريخ')}</th>
                  <th className="p-2 text-start">{t('الشحنة')}</th>
                  <th className="p-2 text-start">{t('من ← إلى')}</th>
                  <th className="p-2 text-start">{t('المركبة / السائق')}</th>
                  <th className="p-2 text-start">{t('التكلفة')}</th>
                </tr>
              </thead>
              <tbody>
                {trips.map((trip) => (
                  <tr key={trip.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-2">
                      <input type="checkbox" aria-label={`${t('تحديد')} ${trip.trip_number}`} checked={selected.has(trip.id)} onChange={() => toggle(trip.id)} />
                    </td>
                    <td className="p-2 font-mono">
                      {trip.trip_number}
                      {trip.status !== 'completed' ? <span className="ms-1 rounded bg-amber-50 px-1 text-[10px] text-amber-700">{t('لم تكتمل')}</span> : null}
                    </td>
                    <td className="p-2 text-xs text-slate-600">{formatDate(trip.date)}</td>
                    <td className="p-2">
                      <span className="font-mono">{trip.shipment?.transaction_number ?? '—'}</span>
                      {trip.shipment?.client ? <span className="block text-xs text-slate-500">{localizedName(trip.shipment.client)}</span> : null}
                    </td>
                    <td className="p-2 text-xs">{trip.from ?? '—'} ← {trip.to ?? '—'}</td>
                    <td className="p-2 text-xs">
                      {trip.vehicle ?? '—'}
                      {trip.driver ? <span className="block text-slate-500">{localizedName(trip.driver)}</span> : null}
                    </td>
                    <td className="p-2" dir="ltr">
                      <span className="font-mono">{trip.stored_cost === null ? '—' : formatAmount(trip.stored_cost)}</span>
                      {trip.cost_changed && trip.current_cost !== null ? (
                        <span className="block text-[11px] text-amber-700">{t('العقد الحالي')}: {formatAmount(trip.current_cost)}</span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-slate-500">
            {selected.size} {t('رحلة محددة')}
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={close}>{t('إلغاء')}</Button>
            <Button
              type="button"
              disabled={selected.size === 0}
              onClick={() => {
                onPick(trips.filter((trip) => selected.has(trip.id)))
                close()
              }}
            >
              {t('إضافة الرحلات')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
