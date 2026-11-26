import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertCircle, Inbox, Plus, RotateCcw } from 'lucide-react'
import axios from 'axios'
import { getErrorMessage } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { ShipmentMode } from '@/features/shipments/types/shipment.type'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_ORDER_CONTAINER_PERMISSIONS, TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { TRANSPORT_SHIPMENT_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { useTransportWorkQueue, useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import { TransportWorkQueueRow } from './TransportWorkQueueRow'
import { useWorkQueueItemOrders } from './useWorkQueueItemOrders'
import {
  useWorkQueueOrderContainers,
  useWorkQueueOrderProgress,
} from './useWorkQueueOperationalLookups'
import {
  WORK_QUEUE_MODE_FILTERS,
  WORK_QUEUE_TABS,
  matchesWorkQueueTab,
  parseWorkQueueTab,
  resolveWorkQueueStage,
  type WorkQueueTab,
} from './workQueuePresentation'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '../shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '../shared/TransportListFilters'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

const PER_PAGE = 20

function isForbidden(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403
}

function parseMode(value: string | null): ShipmentMode | '' {
  if (value === 'sea' || value === 'air' || value === 'land') return value
  return ''
}

export function TransportWorkQueuePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canLookupOrder = hasPermission(TRANSPORT_ORDER_PERMISSIONS.index)
  const canViewProgress = hasPermission(TRANSPORT_ORDER_CONTAINER_PERMISSIONS.progressShow)
  const canViewContainers = hasPermission(TRANSPORT_ORDER_CONTAINER_PERMISSIONS.index)
  const canCreateShipment = hasPermission(TRANSPORT_SHIPMENT_PERMISSIONS.store)
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1)
  const search = searchParams.get('search') ?? ''
  const focusedShipmentId = Number.parseInt(searchParams.get('shipment_id') || '', 10)
  const tab = parseWorkQueueTab(searchParams.get('tab'), searchParams.get('status'))
  const shipmentMode = parseMode(searchParams.get('shipment_mode'))
  const debouncedSearch = useDebouncedValue(search, 400)

  const params = useMemo(
    () => ({
      page,
      per_page: PER_PAGE,
      search: debouncedSearch || undefined,
      shipment_mode: shipmentMode || undefined,
      sort_by: 'entered_transport_at',
      sort_dir: 'desc' as const,
    }),
    [debouncedSearch, page, shipmentMode]
  )

  const { data, isLoading, isError, error, refetch } = useTransportWorkQueue(params)
  const items = getPaginatedItems(data)
  const apiTotal = getTotalCount(data)
  const { data: focusedItem } = useTransportWorkQueueItem(
    focusedShipmentId > 0 ? focusedShipmentId : undefined
  )
  const listIds = new Set(items.map((item) => item.shipment_id))
  const pinnedItem =
    focusedItem && focusedItem.shipment_id === focusedShipmentId && !listIds.has(focusedItem.shipment_id)
      ? focusedItem
      : null
  const sourceItems = pinnedItem ? [pinnedItem, ...items] : items
  const shipmentIds = sourceItems.map((item) => item.shipment_id)
  const { byShipmentId } = useWorkQueueItemOrders(shipmentIds, canLookupOrder)
  const containerOrderIds = sourceItems.flatMap((item) => {
    if (!item.cargo.is_container_cargo) return []
    const orderId = byShipmentId.get(item.shipment_id)?.order?.id
    return orderId ? [orderId] : []
  })
  const containerFetchIds = sourceItems.flatMap((item) => {
    if (!item.cargo.is_container_cargo) return []
    const order = byShipmentId.get(item.shipment_id)?.order
    if (!order?.id) return []
    if (order.containers && order.containers.length > 0) return []
    return [order.id]
  })
  const { byOrderId: progressByOrderId } = useWorkQueueOrderProgress(
    containerOrderIds,
    canViewProgress
  )
  const { byOrderId: containersByOrderId } = useWorkQueueOrderContainers(
    containerFetchIds,
    canViewContainers
  )

  const visibleItems = sourceItems.filter((item) => {
    const lookup = byShipmentId.get(item.shipment_id)
    if (canLookupOrder && lookup?.isLoading) {
      if (tab === 'all') return true
      if (tab === 'new') return item.transport_status === 'new'
      return item.transport_status === 'working'
    }
    const stage = resolveWorkQueueStage(lookup?.order ?? null)
    return matchesWorkQueueTab(stage, tab)
  })

  const headingCount =
    visibleItems.length > 0
      ? visibleItems.length
      : tab === 'all'
        ? apiTotal || items.length
        : 0

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key === 'tab') next.delete('status')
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
        <p className="font-medium text-slate-800">{t('ليست لديك صلاحية لعرض قائمة عمل النقل')}</p>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className="h-12 w-12 text-red-500" />
        <p className="font-medium text-red-600">{t('حدث خطأ في تحميل قائمة العمل')}</p>
        <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
        <Button type="button" onClick={() => refetch()} className="btn-primary">
          <RotateCcw className="me-2 h-4 w-4" />
          
          {t('إعادة المحاولة')}
        </Button>
      </div>
    )
  }

  const showEmpty = !isLoading && visibleItems.length === 0

  const rowExtras = (shipmentId: number) => {
    const order = byShipmentId.get(shipmentId)?.order ?? null
    const orderId = order?.id
    return {
      activeOrder: order,
      isOrderLookupLoading: Boolean(byShipmentId.get(shipmentId)?.isLoading),
      progress: orderId ? progressByOrderId.get(orderId)?.progress ?? null : null,
      containers:
        (orderId ? containersByOrderId.get(orderId)?.containers : null) ??
        order?.containers ??
        null,
    }
  }

  return (
    <TransportListPageLayout contentClassName="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-slate-800">
          {t('شحنات النقل')}
          <span className="ms-2 text-sm font-normal text-slate-500">
            {headingCount.toLocaleString(getDateLocale())}  {t('شحنة')}
          </span>
        </h1>
        {canCreateShipment ? (
          <Link to="/transport/shipments/new" className="btn-primary btn-sm inline-flex items-center gap-1">
            <Plus className="h-4 w-4" />
            {t('شحنة نقل جديدة')}
          </Link>
        ) : null}
      </div>

      <div className="inline-flex max-w-full flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-1">
        {WORK_QUEUE_TABS.map((option) => {
          const active = tab === option.value
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => updateParam('tab', option.value)}
              className={cn(
                'rounded-md px-3.5 py-2 text-sm font-semibold transition-colors',
                active ? tabActiveClass(option.value) : 'text-slate-500 hover:text-slate-700'
              )}
            >
              {t(option.label)}
            </button>
          )
        })}
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => updateParam('search', value)}
        searchPlaceholder={t('البحث برقم العملية أو البوليصة أو البيان...')}
        chips={
          shipmentMode
            ? [
                {
                  key: 'shipment_mode',
                  label: WORK_QUEUE_MODE_FILTERS.find((option) => option.value === shipmentMode)?.label ?? shipmentMode,
                },
              ]
            : []
        }
        onClearChip={() => updateParam('shipment_mode', '')}
        onReset={() => updateParam('shipment_mode', '')}
        panelId="transport-work-queue-filters"
      >
        <TransportFilterField label={t('وسيلة الشحن')} className="col-span-2">
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[148px]')}
            value={shipmentMode}
            onChange={(event) => updateParam('shipment_mode', event.target.value)}
            aria-label={t('وسيلة الشحن')}
          >
            {WORK_QUEUE_MODE_FILTERS.map((option) => (
              <option key={option.value || 'all-modes'} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
      </TransportListFilters>

      {isLoading ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-11 animate-pulse border-b border-slate-100 bg-slate-50 last:border-0" />
          ))}
        </div>
      ) : showEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white py-12 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100">
            <Inbox className="h-6 w-6 text-slate-300" />
          </div>
          <h3 className="mb-1 font-semibold text-slate-600">{t('لا توجد شحنات في قائمة العمل')}</h3>
          <p className="text-sm text-slate-400">
            {t('سجّل شحنة نقل جديدة لتظهر هنا.')}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="md:hidden divide-y divide-slate-100">
            {visibleItems.map((item) => (
              <TransportWorkQueueRow
                key={item.shipment_id}
                item={item}
                {...rowExtras(item.shipment_id)}
                focused={item.shipment_id === focusedShipmentId}
                variant="mobile"
              />
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-3 py-2 text-start text-[11px] font-semibold text-slate-500">{t('رقم المعاملة')}</th>
                  <th className="px-3 py-2 text-start text-[11px] font-semibold text-slate-500">{t('رقم البوليصة')}</th>
                  <th className="px-3 py-2 text-start text-[11px] font-semibold text-slate-500">{t('العميل')}</th>
                  <th className="px-3 py-2 text-start text-[11px] font-semibold text-slate-500">{t('وسيلة الشحن')}</th>
                  <th className="px-3 py-2 text-start text-[11px] font-semibold text-slate-500">{t('الميناء')}</th>
                  <th className="px-3 py-2 text-start text-[11px] font-semibold text-slate-500">{t('الوجهة')}</th>
                  <th className="px-3 py-2 text-start text-[11px] font-semibold text-slate-500">{t('حالة الحاويات')}</th>
                  <th className="px-3 py-2 text-start text-[11px] font-semibold text-slate-500">{t('رجوع الحاويات')}</th>
                  <th className="px-3 py-2 text-start text-[11px] font-semibold text-slate-500">{t('المرحلة')}</th>
                  <th className="px-3 py-2 text-start text-[11px] font-semibold text-slate-500">{t('الإجراء')}</th>
                </tr>
              </thead>
              <tbody>
                {visibleItems.map((item) => (
                  <TransportWorkQueueRow
                    key={item.shipment_id}
                    item={item}
                    {...rowExtras(item.shipment_id)}
                    focused={item.shipment_id === focusedShipmentId}
                    variant="desktop"
                  />
                ))}
              </tbody>
            </table>
          </div>
          {!isLoading && items.length > 0 ? (
            <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
          ) : null}
        </div>
      )}
    </TransportListPageLayout>
  )
}

function tabActiveClass(tab: WorkQueueTab): string {
  switch (tab) {
    case 'new':
      return 'bg-cyan-50 text-cyan-800 shadow-sm'
    case 'order':
      return 'bg-indigo-50 text-indigo-800 shadow-sm'
    case 'working':
      return 'bg-amber-50 text-amber-800 shadow-sm'
    default:
      return 'bg-white text-slate-800 shadow-sm'
  }
}
