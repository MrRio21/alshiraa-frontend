import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { ClipboardList, MoreHorizontal, Play } from 'lucide-react'
import { axiosInstance, getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Can } from '@/components/shared/Can'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { shipmentService } from '@/features/shipments/api/shipmentService'
import { SHIPMENT_MODE_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { ShipmentMode } from '@/features/shipments/types/shipment.type'
import {
  TRANSPORT_ORDER_PERMISSIONS,
  TRANSPORT_ORDER_SORT_OPTIONS,
  TRANSPORT_ORDER_STATUS_FILTER_OPTIONS,
} from '../../constants/transportOrder.constants'
import { useTransportOrders } from '../../hooks/useTransportOrders'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import { formatTransportCityName, formatTransportDate } from '../../utils/transportOrder.helpers'
import type { TransportOrder, TransportOrderListParams, TransportOrderStatus } from '../../types/transportOrder.type'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '../shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '../shared/TransportListFilters'
import { t } from '@/i18n/t'

const TABLE_COLS = 10
const LIST_SORT_OPTIONS = TRANSPORT_ORDER_SORT_OPTIONS
const LIST_STATUS_FILTER_OPTIONS = TRANSPORT_ORDER_STATUS_FILTER_OPTIONS.filter(
  (option) => option.value !== 'completed'
)
export function TransportOrdersListPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const params: TransportOrderListParams = {
    page,
    per_page: 10,
    search: search || undefined,
    status: (status || undefined) as TransportOrderStatus | undefined,
    client_id: clientId ?? undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
  }

  const { data, isLoading, error } = useTransportOrders(params)
  const orders = getPaginatedItems(data).filter((order) => order.status !== 'completed')
  const extrasByShipmentId = useOrderShipmentTransportFields(orders)
  const defaultSort = sortBy === 'created_at' && sortDir === 'desc'
  const statusLabel = LIST_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const sortLabel = LIST_SORT_OPTIONS.find((option) => option.value === sortBy)?.label
  const filterChips = [
    status && statusLabel ? { key: 'status', label: statusLabel } : null,
    clientId ? { key: 'clientId', label: t('عميل محدد') } : null,
    !defaultSort && sortLabel
      ? { key: 'sort', label: `${t(sortLabel)} · ${sortDir === 'asc' ? t('تصاعدي') : t('تنازلي')}` }
      : null,
  ].filter((chip): chip is { key: string; label: string } => Boolean(chip))
  const hasFilters = Boolean(search || filterChips.length)

  function clearFilter(key: string) {
    if (key === 'status') setStatus('')
    else if (key === 'clientId') setClientId(null)
    else if (key === 'sort') {
      setSortBy('created_at')
      setSortDir('desc')
    }
    setPage(1)
  }

  function resetFilters() {
    setStatus('')
    setClientId(null)
    setSortBy('created_at')
    setSortDir('desc')
    setPage(1)
  }

  if (error) {
    return (
      <div className="px-1 py-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <TransportListPageLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[17px] font-semibold leading-tight text-slate-900">{t('أوامر النقل')}</h1>
          <p className="mt-0.5 text-[12px] text-slate-500">{t('سجل أوامر النقل حسب المعاملة')}</p>
        </div>
        <Can permission={TRANSPORT_ORDER_PERMISSIONS.store}>
          <Link to="/transport/work-queue" className="btn-primary btn-sm shrink-0">
            <ClipboardList className="h-3.5 w-3.5" />
            
            {t('إنشاء من قائمة العمل')}
          </Link>
        </Can>
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('البحث برقم المعاملة أو أمر النقل...')}
        chips={filterChips}
        onClearChip={clearFilter}
        onReset={resetFilters}
        panelId="transport-orders-filters"
      >
        <TransportFilterField label={t('الحالة')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[118px]')}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            aria-label={t('الحالة')}
          >
            {LIST_STATUS_FILTER_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {t(f.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
        <TransportFilterField label={t('العميل')} className="col-span-2 sm:col-span-1">
          <div className="lg:w-[160px]">
            <ClientSelect
              value={clientId}
              onChange={(id) => {
                setClientId(id)
                setPage(1)
              }}
              allowEmpty
              emptyLabel={t('كل العملاء')}
              className={TRANSPORT_FILTER_CONTROL}
            />
          </div>
        </TransportFilterField>
        <TransportFilterField label={t('الترتيب')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[128px]')}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label={t('تاريخ الإنشاء / الترتيب')}
          >
            {LIST_SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
        <TransportFilterField label={t('الاتجاه')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[84px]')}
            value={sortDir}
            onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')}
            aria-label={t('اتجاه الترتيب')}
          >
            <option value="desc">{t('تنازلي')}</option>
            <option value="asc">{t('تصاعدي')}</option>
          </select>
        </TransportFilterField>
      </TransportListFilters>

      <div className="overflow-hidden rounded-md border border-slate-200 bg-white md:overflow-x-auto">
        <div className="md:hidden">
          {isLoading ? (
            <MobileOrdersSkeleton />
          ) : orders.length === 0 ? (
            <OrdersEmptyState hasFilters={hasFilters} />
          ) : (
            <div className="divide-y divide-slate-100">
              {orders.map((order) => (
                <MobileOrderCard
                  key={order.id}
                  order={order}
                  extra={extraForOrder(order, extrasByShipmentId)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="hidden md:block">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th className="px-3 py-2 text-start text-[11px] font-semibold tracking-wide text-slate-500">
                  
                  {t('رقم المعاملة')}
                </th>
                <th className="px-3 py-2 text-start text-[11px] font-semibold tracking-wide text-slate-500">
                  
                  {t('رقم أمر النقل')}
                </th>
                <th className="px-3 py-2 text-start text-[11px] font-semibold tracking-wide text-slate-500">
                  
                  {t('رقم البوليصة')}
                </th>
                <th className="px-3 py-2 text-start text-[11px] font-semibold tracking-wide text-slate-500">
                  
                  {t('العميل')}
                </th>
                <th className="px-3 py-2 text-start text-[11px] font-semibold tracking-wide text-slate-500">
                  
                  {t('نوع النقل')}
                </th>
                <th className="px-3 py-2 text-start text-[11px] font-semibold tracking-wide text-slate-500">
                  
                  {t('عدد الحاويات')}
                </th>
                <th className="px-3 py-2 text-start text-[11px] font-semibold tracking-wide text-slate-500">
                  
                  {t('المسار')}
                </th>
                <th className="px-3 py-2 text-start text-[11px] font-semibold tracking-wide text-slate-500">
                  
                  {t('الحالة')}
                </th>
                <th className="px-3 py-2 text-start text-[11px] font-semibold tracking-wide text-slate-500">
                  
                  {t('تاريخ الإنشاء')}
                </th>
                <th className="px-2 py-2 text-end text-[11px] font-semibold tracking-wide text-slate-500">
                  
                  {t('الإجراء')}
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <OrdersTableSkeleton />
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLS}>
                    <OrdersEmptyState hasFilters={hasFilters} />
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <OrderTableRow
                    key={order.id}
                    order={order}
                    extra={extraForOrder(order, extrasByShipmentId)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
        {!isLoading && orders.length > 0 ? (
          <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
        ) : null}
      </div>
    </TransportListPageLayout>
  )
}

function OrderTableRow({
  order,
  extra,
}: {
  order: TransportOrder
  extra?: ShipmentTransportFields
}) {
  const blNumber = getOrderBlNumber(order)
  const clientName = getOrderClientName(order)
  const route = getOrderRouteLabel(order)
  const transportType = getOrderTransportType(order, extra)
  const containers = getOrderContainerCountLabel(order, extra)
  const action = getOrderPrimaryAction(order, extra)

  return (
    <tr className="group border-b border-slate-100 last:border-b-0 hover:bg-slate-50/80">
      <td className="h-14 px-3 align-middle text-start">
        <OrderTransactionLink order={order} />
      </td>
      <td className="h-14 px-3 align-middle text-start">
        <LtrText className="max-w-[10rem] truncate font-mono text-[12px] text-slate-500" title={order.order_number}>
          {order.order_number}
        </LtrText>
      </td>
      <td className="h-14 px-3 align-middle text-start">
        {blNumber ? (
          <LtrText className="max-w-[11rem] truncate text-[12.5px] text-slate-600" title={blNumber}>
            {blNumber}
          </LtrText>
        ) : (
          <span className="text-[13px] text-slate-300">—</span>
        )}
      </td>
      <td className="h-14 max-w-[10rem] truncate px-3 align-middle text-[13px] text-slate-700" title={clientName}>
        {clientName}
      </td>
      <td className="h-14 px-3 align-middle">
        <TransportTypeBadge type={transportType} />
      </td>
      <td className="h-14 whitespace-nowrap px-3 align-middle text-[13px] tabular-nums text-slate-700">
        {containers}
      </td>
      <td className="h-14 px-3 align-middle">
        <RouteLabel pickup={route.pickup} delivery={route.delivery} />
      </td>
      <td className="h-14 px-3 align-middle">
        <TransportOrderStatusBadge status={order.status} label={order.status_label} />
      </td>
      <td className="h-14 whitespace-nowrap px-3 align-middle text-[12px] text-slate-500">
        {formatTransportDate(order.created_at)}
      </td>
      <td className="h-14 px-2 align-middle">
        <div className="flex items-center justify-end gap-1 whitespace-nowrap">
          <OrderPrimaryActionLink action={action} ghostClassName="h-7 px-2 text-[12px] hover:bg-slate-100" />
          <OrderRowOverflow order={order} extra={extra} />
        </div>
      </td>
    </tr>
  )
}

function MobileOrderCard({
  order,
  extra,
}: {
  order: TransportOrder
  extra?: ShipmentTransportFields
}) {
  const blNumber = getOrderBlNumber(order)
  const clientName = getOrderClientName(order)
  const route = getOrderRouteLabel(order)
  const transportType = getOrderTransportType(order, extra)
  const containers = getOrderContainerCountLabel(order, extra)
  const action = getOrderPrimaryAction(order, extra)

  return (
    <div className="space-y-2 px-3 py-3">
      <div className="flex items-start justify-between gap-2">
        <OrderTransactionLink order={order} />
        <TransportOrderStatusBadge status={order.status} label={order.status_label} />
      </div>
      <LtrText className="truncate font-mono text-[12px] text-slate-500">{order.order_number}</LtrText>
      {blNumber ? (
        <LtrText className="truncate text-[12.5px] text-slate-600" title={blNumber}>
          {blNumber}
        </LtrText>
      ) : (
        <p className="text-[12.5px] text-slate-300">—</p>
      )}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-700">
        <span className="truncate">{clientName}</span>
        <span className="text-slate-300">·</span>
        <TransportTypeBadge type={transportType} />
      </div>
      <p className="text-[13px] tabular-nums text-slate-600">{containers}</p>
      <RouteLabel pickup={route.pickup} delivery={route.delivery} />
      <p className="text-[12px] text-slate-500">{formatTransportDate(order.created_at)}</p>
      <div className="flex items-center justify-between pt-0.5">
        <OrderPrimaryActionLink
          action={action}
          ghostClassName="h-8 border border-slate-200 px-2.5 text-[12px]"
        />
        <OrderRowOverflow order={order} extra={extra} />
      </div>
    </div>
  )
}

function OrderPrimaryActionLink({
  action,
  ghostClassName,
}: {
  action: OrderPrimaryAction
  ghostClassName?: string
}) {
  const isPrimary = action.variant === 'primary'
  return (
    <Link
      to={action.to}
      className={cn(
        isPrimary
          ? 'btn-primary btn-sm shrink-0 whitespace-nowrap'
          : 'inline-flex items-center rounded-md font-medium text-slate-700',
        !isPrimary && ghostClassName
      )}
    >
      {isPrimary ? <Play className="h-3.5 w-3.5" /> : null}
      {t(action.label)}
    </Link>
  )
}

function OrderRowOverflow({
  order,
  extra,
}: {
  order: TransportOrder
  extra?: ShipmentTransportFields
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const action = getOrderPrimaryAction(order, extra)
  const detailsPath = `/transport/orders/${order.id}`
  const showDetailsItem = action.to !== detailsPath

  useEffect(() => {
    if (!open) return
    function handlePointer(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        aria-label={t('إجراءات إضافية')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute start-0 top-full z-30 mt-1 min-w-[11rem] rounded-md border border-slate-200 bg-white py-1 shadow-sm"
        >
          {showDetailsItem && (
            <Link
              role="menuitem"
              to={detailsPath}
              className="block px-3 py-1.5 text-start text-[13px] text-slate-700 hover:bg-slate-50"
              onClick={() => setOpen(false)}
            >
              
              {t('تفاصيل أمر النقل')}
            </Link>
          )}
          <Link
            role="menuitem"
            to={detailsPath}
            className="block px-3 py-1.5 text-start text-[13px] text-slate-700 hover:bg-slate-50"
            onClick={() => setOpen(false)}
          >
            
            {t('عرض الرحلات')}
          </Link>
        </div>
      )}
    </div>
  )
}

function OrdersEmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="px-4 py-8 text-center">
      <p className="text-[13px] font-medium text-slate-600">
        {hasFilters ? t('لا توجد أوامر نقل مطابقة') : t('لا توجد أوامر نقل')}
      </p>
      <Can permission={TRANSPORT_ORDER_PERMISSIONS.store}>
        <Link to="/transport/work-queue" className="btn-primary btn-sm mt-3">
          <ClipboardList className="h-3.5 w-3.5" />
          
          {t('إنشاء من قائمة العمل')}
        </Link>
      </Can>
    </div>
  )
}

function OrdersTableSkeleton() {
  const cells = ['', '', '', '', '', '', '', '', '', '']
  return (
    <>
      {Array.from({ length: 8 }).map((_, index) => (
        <tr key={index} className="border-b border-slate-100">
          {cells.map((visibility, col) => (
            <td key={col} className={cn('h-14 px-3 align-middle', visibility)}>
              <div className="h-3.5 w-[70%] animate-pulse rounded bg-slate-100" />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

function MobileOrdersSkeleton() {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="space-y-2 px-3 py-3">
          <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-40 animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-48 animate-pulse rounded bg-slate-100" />
        </div>
      ))}
    </div>
  )
}

function TransportTypeBadge({ type }: { type: OrderTransportType }) {
  if (!type.label) return <span className="text-[13px] text-slate-300">—</span>
  return (
    <span
      className={cn(
        'inline-flex max-w-full truncate rounded px-1.5 py-0.5 text-[11px] font-medium',
        type.toneClass
      )}
    >
      {t(type.label)}
    </span>
  )
}

function RouteLabel({ pickup, delivery }: { pickup: string; delivery: string }) {
  return (
    <p className="truncate text-[13px] leading-5 text-slate-700" title={`${pickup} → ${delivery}`}>
      <span>{pickup}</span>
      <span className="mx-1 text-slate-300">←</span>
      <span>{delivery}</span>
    </p>
  )
}

function LtrText({
  children,
  className,
  title,
}: {
  children: string
  className?: string
  title?: string
}) {
  return (
    <span dir="ltr" className={cn('inline-block [unicode-bidi:isolate]', className)} title={title}>
      {children}
    </span>
  )
}

interface OrderTransportType {
  label: string | null
  toneClass: string
}

function OrderTransactionLink({ order }: { order: TransportOrder }) {
  const label = getOrderTransactionLabel(order)

  return (
    <Link
      to={`/transport/orders/${order.id}`}
      className="inline-block max-w-[10rem] truncate text-sm font-bold text-[#1B4F9C] hover:underline"
      title={label}
    >
      <span dir="ltr" className="inline-block [unicode-bidi:isolate]">
        {label}
      </span>
    </Link>
  )
}

function getOrderTransactionLabel(order: TransportOrder): string {
  return (
    order.shipment?.transaction_number?.trim() ||
    order.shipment?.shipment_number?.trim() ||
    (order.shipment_id ? `#${order.shipment_id}` : order.shipment?.id ? `#${order.shipment.id}` : '—')
  )
}

function getOrderBlNumber(order: TransportOrder): string | null {
  return order.shipment?.bl_number?.trim() || null
}

function getOrderClientName(order: TransportOrder): string {
  return order.client?.name_ar?.trim() || order.client?.name?.trim() || '—'
}

function getOrderRouteLabel(order: TransportOrder): { pickup: string; delivery: string } {
  return {
    pickup:
      formatTransportCityName(order.pickup_city) ||
      formatTransportCityName(order.pickup?.city) ||
      t('غير محدد'),
    delivery:
      formatTransportCityName(order.delivery_city) ||
      formatTransportCityName(order.delivery?.city) ||
      t('غير محدد'),
  }
}

function getOrderTransportType(
  order: TransportOrder,
  extra?: ShipmentTransportFields
): OrderTransportType {
  const mode = resolveTransportMode(order, extra)
  if (mode === 'air') return { label: t('جوي'), toneClass: 'bg-violet-50 text-violet-800' }
  if (mode === 'land') return { label: t('بري'), toneClass: 'bg-teal-50 text-teal-800' }
  if (mode === 'sea') return { label: t('بحري'), toneClass: 'bg-sky-50 text-sky-800' }

  const fallback = mode ? (t(SHIPMENT_MODE_LABELS[mode as ShipmentMode]) ?? null) : null
  return { label: fallback, toneClass: 'bg-slate-100 text-slate-700' }
}

interface ShipmentTransportFields {
  mode: string | null
  form: string | null
  containersCount: number | null
  isContainerCargo: boolean
}

function extraForOrder(
  order: TransportOrder,
  extras: Map<number, ShipmentTransportFields>
): ShipmentTransportFields | undefined {
  const shipmentId = orderShipmentId(order)
  return shipmentId ? extras.get(shipmentId) : undefined
}

function orderShipmentId(order: TransportOrder): number | null {
  const id = order.shipment_id ?? order.shipment?.id
  return id != null && id > 0 ? id : null
}

function readRecordString(source: unknown, key: string): string | null {
  if (!source || typeof source !== 'object') return null
  const value = (source as Record<string, unknown>)[key]
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function readRecordNumber(source: unknown, key: string): number | null {
  if (!source || typeof source !== 'object') return null
  const value = (source as Record<string, unknown>)[key]
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  if (typeof value === 'string' && value.trim()) {
    const numeric = Number.parseFloat(value)
    if (Number.isFinite(numeric) && numeric > 0) return numeric
  }
  return null
}

function positiveCount(...candidates: unknown[]): number | null {
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate > 0) {
      return candidate
    }
    if (typeof candidate === 'string' && candidate.trim()) {
      const numeric = Number.parseFloat(candidate)
      if (Number.isFinite(numeric) && numeric > 0) return numeric
    }
    if (Array.isArray(candidate) && candidate.length > 0) return candidate.length
  }
  return null
}

function localContainerCount(order: TransportOrder): number | null {
  return positiveCount(
    order.containers,
    readRecordNumber(order, 'containers_count'),
    readRecordNumber(order.shipment, 'containers_count'),
    readRecordNumber(order.shipment, 'loaded_containers_count')
  )
}

function normalizeModeToken(value: string | null | undefined): string | null {
  if (!value) return null
  const token = value.trim().toLowerCase()
  if (token === 'sea' || token === t('بحري')) return 'sea'
  if (token === 'air' || token === t('جوي') || token === 'air_cargo') return 'air'
  if (token === 'land' || token === t('بري') || token === 'land_cargo') return 'land'
  return token
}

function normalizeFormToken(value: string | null | undefined): string | null {
  if (!value) return null
  return value.trim().toLowerCase()
}

function modeFromForm(form: string | null): 'sea' | 'air' | 'land' | null {
  if (!form) return null
  if (form === 'air' || form === 'air_cargo' || form === t('جوي')) return 'air'
  if (form === 'land' || form === 'land_cargo' || form === t('بري')) return 'land'
  if (
    form === 'container' ||
    form === 'bulk' ||
    form === 'general_cargo' ||
    form === 'sea' ||
    form === t('بحري')
  ) {
    return 'sea'
  }
  return null
}

function resolveTransportMode(
  order: TransportOrder,
  extra?: ShipmentTransportFields
): string | null {
  const mode = normalizeModeToken(
    extra?.mode ||
      order.shipment?.shipment_mode ||
      readRecordString(order, 'shipment_mode')
  )
  if (mode === 'sea' || mode === 'air' || mode === 'land') return mode

  const form = normalizeFormToken(
    extra?.form || order.shipment?.cargo_form || readRecordString(order, 'cargo_form')
  )
  const fromForm = modeFromForm(form)
  if (fromForm) return fromForm

  const category = typeof order.cargo_category === 'string' ? order.cargo_category.trim().toLowerCase() : null
  if (category === 'mixed_container' || category === 'bulk') return 'sea'
  if (category === 'packages' && extra?.mode === 'air') return 'air'

  return mode
}

function isSeaContainerOrder(order: TransportOrder, extra?: ShipmentTransportFields): boolean {
  if (extra?.isContainerCargo) return true
  const mode = resolveTransportMode(order, extra)
  const form = normalizeFormToken(
    extra?.form || order.shipment?.cargo_form || readRecordString(order, 'cargo_form')
  )
  if (mode === 'sea' && form === 'container') return true
  return isSeaContainerCargo(null, order)
}

function getOrderContainerCountLabel(order: TransportOrder, extra?: ShipmentTransportFields): string {
  const mode = resolveTransportMode(order, extra)
  if (mode === 'air' || mode === 'land') return '—'

  const count = localContainerCount(order) ?? extra?.containersCount ?? null
  const seaContainer =
    isSeaContainerOrder(order, extra) || extra?.isContainerCargo === true || mode === 'sea'
  if (!seaContainer || count == null) return '—'
  if (count === 1) return t('1 حاوية')
  return `${count} حاويات`
}

type OrderPrimaryAction = {
  label: string
  to: string
  variant: 'primary' | 'ghost'
}

function getOrderPrimaryAction(
  order: TransportOrder,
  extra?: ShipmentTransportFields
): OrderPrimaryAction {
  const seaContainer = isSeaContainerOrder(order, extra)
  const isActive = order.status !== 'completed' && order.status !== 'cancelled'
  if (seaContainer && isActive) {
    return { label: 'فتح التشغيل', to: transportContainerWorkspacePath(order.id), variant: 'primary' }
  }
  return { label: 'عرض التفاصيل', to: `/transport/orders/${order.id}`, variant: 'ghost' }
}

function useOrderShipmentTransportFields(orders: TransportOrder[]): Map<number, ShipmentTransportFields> {
  const missingIds = Array.from(
    new Set(
      orders
        .map(orderShipmentId)
        .filter((id): id is number => id != null)
        .filter((id) => {
          const order = orders.find((row) => orderShipmentId(row) === id)
          if (!order) return false
          const mode = resolveTransportMode(order)
          if (mode === 'air' || mode === 'land') return false
          if (localContainerCount(order) != null && mode) return false
          return true
        })
    )
  )

  const results = useQueries({
    queries: missingIds.map((shipmentId) => ({
      queryKey: ['transport-orders-list', 'shipment-transport-fields', shipmentId],
      queryFn: () => fetchShipmentTransportFields(shipmentId),
      staleTime: 60_000,
      retry: false,
    })),
  })

  const map = new Map<number, ShipmentTransportFields>()
  missingIds.forEach((id, index) => {
    const fields = results[index]?.data
    if (fields) map.set(id, fields)
  })
  return map
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function unwrapWorkQueueItem(raw: unknown): TransportWorkQueueItem | null {
  const rec = asRecord(raw)
  if (!rec) return null
  if ('cargo' in rec || 'shipment_id' in rec || 'shipment_mode' in rec) {
    return rec as unknown as TransportWorkQueueItem
  }
  return unwrapWorkQueueItem(rec.data)
}

function fieldsFromWorkQueue(item: TransportWorkQueueItem): ShipmentTransportFields {
  const cargo = item.cargo
  return {
    mode: item.shipment_mode ?? null,
    form: item.cargo_form ?? null,
    containersCount: positiveCount(cargo?.containers_count, cargo?.containers),
    isContainerCargo: Boolean(cargo?.is_container_cargo),
  }
}

function fieldsFromShipment(shipment: {
  shipment_mode?: string | null
  cargo_form?: string | null
  containers_count?: number | null
  loaded_containers_count?: number | null
  containers?: unknown
}): ShipmentTransportFields {
  return {
    mode: shipment.shipment_mode ?? null,
    form: shipment.cargo_form ?? null,
    containersCount: positiveCount(
      shipment.containers_count,
      shipment.loaded_containers_count,
      shipment.containers
    ),
    isContainerCargo: shipment.shipment_mode === 'sea' && shipment.cargo_form === 'container',
  }
}

function mergeTransportFields(
  primary?: ShipmentTransportFields | null,
  fallback?: ShipmentTransportFields | null
): ShipmentTransportFields {
  return {
    mode: primary?.mode || fallback?.mode || null,
    form: primary?.form || fallback?.form || null,
    containersCount: primary?.containersCount ?? fallback?.containersCount ?? null,
    isContainerCargo: Boolean(primary?.isContainerCargo || fallback?.isContainerCargo),
  }
}

async function fetchShipmentTransportFields(shipmentId: number): Promise<ShipmentTransportFields> {
  let fromQueue: ShipmentTransportFields | null = null
  try {
    const res = await axiosInstance.get<unknown>(`/transport/work-queue/${shipmentId}`, {
      skipGlobalErrorHandler: true,
    })
    const item = unwrapWorkQueueItem(res.data)
    if (item) fromQueue = fieldsFromWorkQueue(item)
  } catch {
    fromQueue = null
  }

  if (fromQueue?.mode && fromQueue.containersCount != null) return fromQueue

  try {
    const shipment = await shipmentService.getById(shipmentId, { skipGlobalErrorHandler: true })
    return mergeTransportFields(fromQueue, fieldsFromShipment(shipment))
  } catch {
    return fromQueue ?? { mode: null, form: null, containersCount: null, isContainerCargo: false }
  }
}


