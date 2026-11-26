import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Container, Loader2, PackageOpen, Plus, Search } from 'lucide-react'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { t } from '@/i18n/t'
import { CARGO_FORM_LABELS } from '@/features/shipments/utils/shipmentLabels'
import { useTransportWorkQueue } from '../../hooks/useTransportWorkQueue'
import { TRANSPORT_SHIPMENT_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { formatTransportCityName } from '../../utils/transportOrder.helpers'
import { workQueuePartyName } from '../../utils/transportWorkQueue.helpers'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * "إنشاء أمر نقل": pick the shipment the order is for, then go straight to its
 * create-order page. Lists only shipments that have no transport order yet.
 */
export function StartTransportOrderDialog({ open, onOpenChange }: Props) {
  const navigate = useNavigate()
  const canRegisterShipment = useAuthStore((state) =>
    state.hasPermission(TRANSPORT_SHIPMENT_PERMISSIONS.store)
  )
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [search])

  // Start fresh each time the dialog is closed.
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setSearch('')
      setDebounced('')
      setActiveIndex(0)
    }
    onOpenChange(next)
  }

  // Newest first; nothing is fetched while the dialog is closed.
  const { data, isLoading, isFetching, isError } = useTransportWorkQueue(
    {
      without_order: true,
      search: debounced || undefined,
      per_page: 20,
      sort_by: 'created_at',
      sort_dir: 'desc',
    },
    open
  )
  const items = open ? getPaginatedItems(data) : []
  // Keep the highlight inside the current results without an effect.
  const highlighted = items.length === 0 ? -1 : Math.min(activeIndex, items.length - 1)

  const choose = (item: TransportWorkQueueItem) => {
    handleOpenChange(false)
    navigate(`/transport/work-queue/${item.shipment_id}/create-order`)
  }

  const moveTo = (index: number) => {
    setActiveIndex(index)
    listRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (items.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveTo(Math.min(highlighted + 1, items.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveTo(Math.max(highlighted - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const item = items[highlighted]
      if (item) choose(item)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">
        {/* Header */}
        <div className="border-b border-slate-100 bg-gradient-to-b from-navy-50/70 to-white px-5 pb-4 pt-5">
          <DialogTitle className="pe-8 text-base font-semibold text-slate-900">{t('إنشاء أمر نقل')}</DialogTitle>
          <DialogDescription className="mt-1 text-xs text-slate-500">
            {t('اختر الشحنة التي سيُنشأ لها الأمر. تظهر الشحنات التي ليس لها أمر نقل بعد.')}
          </DialogDescription>

          <div className="relative mt-4">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              autoFocus
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={onKeyDown}
              placeholder={t('ابحث برقم العملية أو البوليصة أو البيان...')}
              aria-label={t('بحث عن شحنة')}
              className="input h-11 w-full rounded-xl bg-white ps-9 shadow-sm"
            />
            {isFetching && !isLoading ? (
              <Loader2 className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
            ) : null}
          </div>
        </div>

        {/* Results */}
        <div className="max-h-[min(55vh,26rem)] overflow-y-auto px-2 py-2">
          {isLoading ? (
            <ul className="space-y-1.5 p-1" aria-hidden>
              {Array.from({ length: 4 }).map((_, index) => (
                <li key={index} className="h-[68px] animate-pulse rounded-xl bg-slate-100/80" />
              ))}
            </ul>
          ) : isError ? (
            <p className="px-4 py-10 text-center text-sm text-red-600">{t('تعذر تحميل الشحنات')}</p>
          ) : items.length === 0 ? (
            <EmptyResults searching={Boolean(debounced)} />
          ) : (
            <ul ref={listRef} role="listbox" aria-label={t('الشحنات')} className="space-y-1">
              {items.map((item, index) => (
                <ShipmentOption
                  key={item.shipment_id}
                  item={item}
                  index={index}
                  active={index === highlighted}
                  onHover={() => setActiveIndex(index)}
                  onChoose={() => choose(item)}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          {canRegisterShipment ? (
            <Link
              to="/transport/shipments/new"
              onClick={() => handleOpenChange(false)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:underline"
            >
              <Plus className="h-4 w-4" />
              {t('تسجيل شحنة جديدة')}
            </Link>
          ) : (
            <span />
          )}
          <span className="hidden text-[11px] text-slate-400 sm:inline">
            {t('↑ ↓ للتنقل · Enter للاختيار')}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function ShipmentOption({
  item,
  index,
  active,
  onHover,
  onChoose,
}: {
  item: TransportWorkQueueItem
  index: number
  active: boolean
  onHover: () => void
  onChoose: () => void
}) {
  const from = formatTransportCityName(item.delivery.pickup_city) ?? item.port_of_entry?.name ?? null
  const to = formatTransportCityName(item.delivery.delivery_city)
  const isContainer = item.cargo.is_container_cargo
  const cargoLabel = isContainer
    ? `${item.cargo.containers_count} ${t('حاوية')}`
    : t(CARGO_FORM_LABELS[item.cargo_form as keyof typeof CARGO_FORM_LABELS] ?? String(item.cargo_form ?? '—'))

  return (
    <li role="option" aria-selected={active} data-index={index}>
      <button
        type="button"
        onMouseEnter={onHover}
        onClick={onChoose}
        className={cn(
          'group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors',
          active ? 'border-navy-200 bg-navy-50/70' : 'border-transparent hover:bg-slate-50'
        )}
      >
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
            active ? 'bg-white text-navy-700 shadow-sm' : 'bg-slate-100 text-slate-500'
          )}
        >
          {isContainer ? <Container className="h-5 w-5" /> : <PackageOpen className="h-5 w-5" />}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span dir="ltr" className="font-mono text-sm font-semibold text-slate-900 [unicode-bidi:isolate]">
              {item.transaction_number ?? `#${item.shipment_id}`}
            </span>
            <span className="truncate text-sm text-slate-700">{workQueuePartyName(item.client)}</span>
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            {from || to ? (
              <span>
                {from ?? '—'} <span className="text-slate-300">←</span> {to ?? '—'}
              </span>
            ) : null}
            <span className="text-slate-300">•</span>
            <span>{cargoLabel}</span>
            {item.bl_number ? (
              <>
                <span className="text-slate-300">•</span>
                <span dir="ltr" className="[unicode-bidi:isolate]">
                  B/L {item.bl_number}
                </span>
              </>
            ) : null}
          </span>
        </span>

        <ArrowLeft
          className={cn(
            'h-4 w-4 shrink-0 transition-all ltr:rotate-180',
            active ? 'text-navy-700 opacity-100' : 'text-slate-300 opacity-0 group-hover:opacity-100'
          )}
        />
      </button>
    </li>
  )
}

function EmptyResults({ searching }: { searching: boolean }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <PackageOpen className="h-6 w-6" />
      </span>
      <p className="mt-3 text-sm font-medium text-slate-700">
        {searching ? t('لا توجد شحنة مطابقة') : t('كل الشحنات لها أوامر نقل')}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        {searching
          ? t('جرّب رقمًا آخر، أو سجّل شحنة جديدة.')
          : t('سجّل شحنة جديدة لإنشاء أمر نقل لها.')}
      </p>
    </div>
  )
}
