import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, Inbox, RotateCcw, Search } from 'lucide-react'
import axios from 'axios'
import { getErrorMessage } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/shared/Pagination'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { SHIPMENT_MODE_LABELS, SHIPMENT_MODES } from '@/features/shipments/utils/shipmentLabels'
import type { ShipmentMode } from '@/features/shipments/types/shipment.type'
import { cn } from '@/lib/utils'
import { useTransportWorkQueue, useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import { TRANSPORT_WORK_ITEM_STATUS_FILTER_OPTIONS } from '../../constants/transportWorkQueue.constants'
import type { TransportWorkItemStatus } from '../../types/transportWorkQueue.type'
import { TransportWorkQueueItemCard } from './TransportWorkQueueItemCard'

const PER_PAGE = 15

function isForbidden(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403
}

function parseStatus(value: string | null): TransportWorkItemStatus | '' {
  if (value === 'new' || value === 'working') return value
  return ''
}

function parseMode(value: string | null): ShipmentMode | '' {
  if (value === 'sea' || value === 'air' || value === 'land') return value
  return ''
}

export function TransportWorkQueuePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1)
  const search = searchParams.get('search') ?? ''
  const focusedShipmentId = Number.parseInt(searchParams.get('shipment_id') || '', 10)
  const status = parseStatus(searchParams.get('status'))
  const shipmentMode = parseMode(searchParams.get('shipment_mode'))
  const debouncedSearch = useDebouncedValue(search, 400)

  const params = useMemo(
    () => ({
      page,
      per_page: PER_PAGE,
      search: debouncedSearch || undefined,
      status: status || undefined,
      shipment_mode: shipmentMode || undefined,
      sort_by: 'entered_transport_at',
      sort_dir: 'desc' as const,
    }),
    [debouncedSearch, page, shipmentMode, status]
  )

  const { data, isLoading, isError, error, refetch } = useTransportWorkQueue(params)
  const items = getPaginatedItems(data)
  const total = getTotalCount(data)
  const { data: focusedItem } = useTransportWorkQueueItem(
    focusedShipmentId > 0 ? focusedShipmentId : undefined
  )
  const listIds = new Set(items.map((item) => item.shipment_id))
  const pinnedItem =
    focusedItem && focusedItem.shipment_id === focusedShipmentId && !listIds.has(focusedItem.shipment_id)
      ? focusedItem
      : null

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    next.set('page', '1')
    setSearchParams(next)
  }

  const setPage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams)
    next.set('page', String(nextPage))
    setSearchParams(next)
  }

  if (isError && isForbidden(error)) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-3 animate-slide-up">
        <AlertCircle className="h-12 w-12 text-amber-500" />
        <p className="font-medium text-slate-800">ليست لديك صلاحية لعرض قائمة عمل النقل</p>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className="h-12 w-12 text-red-500" />
        <p className="font-medium text-red-600">حدث خطأ في تحميل قائمة العمل</p>
        <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
        <Button type="button" onClick={() => refetch()} className="btn-primary">
          <RotateCcw className="mr-2 h-4 w-4" />
          إعادة المحاولة
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3 animate-slide-up" dir="rtl">
      <h1 className="text-lg font-bold text-slate-800">
        قائمة عمل النقل
        <span className="ms-2 text-sm font-normal text-slate-500">
          {total.toLocaleString('ar-SA')} شحنة
        </span>
      </h1>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input py-2 pr-10"
            placeholder="البحث برقم المعاملة أو البوليصة أو البيان"
            value={search}
            onChange={(event) => updateParam('search', event.target.value)}
          />
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {TRANSPORT_WORK_ITEM_STATUS_FILTER_OPTIONS.map((option) => {
            const active = status === option.value
            return (
              <button
                key={option.value || 'all'}
                type="button"
                onClick={() => updateParam('status', option.value)}
                className={cn(
                  'rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'bg-white text-[#1B4F9C] shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
        <select
          value={shipmentMode}
          onChange={(event) => updateParam('shipment_mode', event.target.value)}
          className="input w-[132px] py-2"
        >
          <option value="">وسيلة الشحن</option>
          {SHIPMENT_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {SHIPMENT_MODE_LABELS[mode]}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="card h-28 animate-pulse bg-slate-50" />
          ))}
        </div>
      ) : items.length === 0 && !pinnedItem ? (
        <div className="card flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
            <Inbox className="h-7 w-7 text-slate-300" />
          </div>
          <h3 className="mb-1 font-semibold text-slate-600">لا توجد شحنات في قائمة العمل</h3>
          <p className="text-sm text-slate-400">
            تظهر هنا الشحنات بعد تحويلها من المتابعة إلى النقل.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {pinnedItem && (
            <div className="rounded-2xl ring-2 ring-navy-600/40">
              <TransportWorkQueueItemCard item={pinnedItem} />
            </div>
          )}
          {items.map((item) => (
            <div
              key={item.shipment_id}
              className={
                item.shipment_id === focusedShipmentId ? 'rounded-2xl ring-2 ring-navy-600/40' : undefined
              }
            >
              <TransportWorkQueueItemCard item={item} />
            </div>
          ))}
        </div>
      )}

      {!isLoading && items.length > 0 && <Pagination meta={data?.meta} onPageChange={setPage} />}
    </div>
  )
}
