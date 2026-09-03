import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ClipboardList, MoreHorizontal, Search } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { Can } from '@/components/shared/Can'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useAuthStore } from '@/store/authStore'
import { useTransportOrders } from '../../hooks/useTransportOrders'
import {
  TRANSPORT_ORDER_SORT_OPTIONS,
  TRANSPORT_ORDER_STATUS_FILTER_OPTIONS,
} from '../../constants/transportOrder.constants'
import { formatTransportCityName } from '../../utils/transportOrder.helpers'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import type { TransportOrder, TransportOrderListParams, TransportOrderStatus } from '../../types/transportOrder.type'

const TABLE_COLS = 7
const FILTER_CONTROL =
  'h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 shadow-none focus:border-[#1B4F9C] focus:outline-none focus:ring-2 focus:ring-[#1B4F9C]/20'
const SEARCH_CONTROL =
  'h-9 w-full rounded-lg border border-slate-300 bg-white py-0 pl-2.5 pr-8 text-sm font-medium text-slate-800 shadow-sm placeholder:font-normal placeholder:text-slate-400 focus:border-[#1B4F9C] focus:outline-none focus:ring-2 focus:ring-[#1B4F9C]/25'

export function TransportOrdersListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canCreate = hasPermission('transport-orders.store')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [shipmentId, setShipmentId] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const parsedShipmentId = Number(shipmentId)
  const params: TransportOrderListParams = {
    page,
    per_page: 10,
    search: search || undefined,
    status: (status || undefined) as TransportOrderStatus | undefined,
    client_id: clientId ?? undefined,
    shipment_id: shipmentId && Number.isFinite(parsedShipmentId) && parsedShipmentId > 0
      ? parsedShipmentId
      : undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
  }

  const { data, isLoading, error } = useTransportOrders(params)
  const orders = getPaginatedItems(data)
  const total = getTotalCount(data)

  if (error) {
    return (
      <div className="px-1 py-8 text-center text-red-500 animate-slide-up">
        <p>حدث خطأ في تحميل البيانات</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="animate-slide-up space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold leading-tight text-slate-900">أوامر النقل</h1>
          <p className="mt-0.5 text-xs text-slate-500">{formatOrdersCount(total)}</p>
        </div>
        <Can permission="transport-orders.store">
          <Link to="/transport/work-queue" className="btn-primary btn-sm">
            <ClipboardList className="h-3.5 w-3.5" />
            إنشاء من قائمة العمل
          </Link>
        </Can>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
        <div className="relative min-w-[220px] flex-1 basis-[240px] max-w-xl">
          <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            className={SEARCH_CONTROL}
            placeholder="بحث برقم الأمر أو المعاملة..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className={cn(FILTER_CONTROL, 'w-[132px]')}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_ORDER_STATUS_FILTER_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <div className="w-[168px]">
          <ClientSelect
            value={clientId}
            onChange={(id) => {
              setClientId(id)
              setPage(1)
            }}
            allowEmpty
            emptyLabel="كل العملاء"
            className={cn(FILTER_CONTROL, 'w-full')}
          />
        </div>
        <input
          className={cn(FILTER_CONTROL, 'w-[140px]')}
          placeholder="رقم المعاملة"
          value={shipmentId}
          onChange={(e) => {
            setShipmentId(e.target.value)
            setPage(1)
          }}
        />
        <select
          className={cn(FILTER_CONTROL, 'w-[140px]')}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          {TRANSPORT_ORDER_SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          className={cn(FILTER_CONTROL, 'w-[88px]')}
          value={sortDir}
          onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')}
        >
          <option value="desc">تنازلي</option>
          <option value="asc">تصاعدي</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="md:hidden">
          {isLoading ? (
            <MobileOrdersSkeleton />
          ) : orders.length === 0 ? (
            <OrdersEmptyState
              canCreate={canCreate}
              onGoToWorkQueue={() => navigate('/transport/work-queue')}
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {orders.map((order) => (
                <MobileOrderCard
                  key={order.id}
                  order={order}
                  onOpen={() => navigate(`/transport/orders/${order.id}`)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px]" dir="rtl">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/80">
                <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">
                  رقم أمر النقل
                </th>
                <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">
                  رقم المعاملة / الشحنة
                </th>
                <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">
                  العميل
                </th>
                <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">
                  المسار
                </th>
                <th className="w-[108px] px-3 py-2.5 text-right text-xs font-semibold text-slate-600">
                  الحالة
                </th>
                <th className="w-[96px] px-3 py-2.5 text-right text-xs font-semibold text-slate-600">
                  السعر
                </th>
                <th className="w-12 px-2 py-2.5 text-center text-xs font-semibold text-slate-600">
                  <span className="sr-only">إجراءات</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={TABLE_COLS - 1} />
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLS}>
                    <OrdersEmptyState
                      canCreate={canCreate}
                      onGoToWorkQueue={() => navigate('/transport/work-queue')}
                    />
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <OrderTableRow
                    key={order.id}
                    order={order}
                    onOpen={() => navigate(`/transport/orders/${order.id}`)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && orders.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50/70 px-3 py-2">
            <Pagination meta={data?.meta} onPageChange={setPage} />
          </div>
        )}
      </div>
    </div>
  )
}

function OrderTableRow({
  order,
  onOpen,
}: {
  order: TransportOrder
  onOpen: () => void
}) {
  const transaction = getOrderTransactionLabel(order)
  const route = getOrderRouteLabel(order)
  const clientName = order.client?.name_ar ?? order.client?.name ?? '—'

  return (
    <tr
      className="group h-[52px] cursor-pointer border-b border-slate-100 last:border-b-0 transition-colors hover:bg-[#1B4F9C]/[0.04]"
      onClick={onOpen}
    >
      <td className="h-[52px] px-3 align-middle">
        <Link
          to={`/transport/orders/${order.id}`}
          className="inline-block font-mono text-sm font-semibold text-slate-900 underline-offset-2 group-hover:text-[#1B4F9C] group-hover:underline"
          dir="ltr"
          onClick={(e) => e.stopPropagation()}
        >
          {order.order_number}
        </Link>
      </td>
      <td className="h-[52px] px-3 align-middle">
        <span className="font-mono text-[13px] text-slate-500" dir="ltr">
          {transaction}
        </span>
      </td>
      <td className="h-[52px] max-w-[200px] truncate px-3 align-middle text-sm text-slate-700" title={clientName}>
        {clientName}
      </td>
      <td className="h-[52px] px-3 align-middle">
        <RouteLabel pickup={route.pickup} delivery={route.delivery} />
      </td>
      <td className="h-[52px] px-3 align-middle">
        <TransportOrderStatusBadge status={order.status} label={order.status_label} />
      </td>
      <td className="h-[52px] px-3 align-middle text-sm tabular-nums text-slate-700">
        {formatOrderListPrice(order.customer_price, order.currency_code)}
      </td>
      <td className="h-[52px] px-2 align-middle text-center">
        <OrderRowActions orderId={order.id} />
      </td>
    </tr>
  )
}

function MobileOrderCard({
  order,
  onOpen,
}: {
  order: TransportOrder
  onOpen: () => void
}) {
  const transaction = getOrderTransactionLabel(order)
  const route = getOrderRouteLabel(order)
  const clientName = order.client?.name_ar ?? order.client?.name ?? '—'

  return (
    <div
      className="flex cursor-pointer items-start justify-between gap-3 px-3 py-3 hover:bg-slate-50"
      onClick={onOpen}
    >
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={`/transport/orders/${order.id}`}
            className="truncate font-mono text-sm font-semibold text-slate-900"
            dir="ltr"
            onClick={(e) => e.stopPropagation()}
          >
            {order.order_number}
          </Link>
          <TransportOrderStatusBadge status={order.status} label={order.status_label} />
        </div>
        <p className="font-mono text-[13px] text-slate-500" dir="ltr">
          {transaction}
        </p>
        <p className="truncate text-sm text-slate-700">{clientName}</p>
        <RouteLabel pickup={route.pickup} delivery={route.delivery} />
        <p className="text-sm tabular-nums text-slate-600">
          {formatOrderListPrice(order.customer_price, order.currency_code)}
        </p>
      </div>
      <OrderRowActions orderId={order.id} />
    </div>
  )
}

function OrderRowActions({ orderId }: { orderId: number }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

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
    <div ref={ref} className="relative" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
        aria-label="إجراءات أمر النقل"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full z-30 mt-1 min-w-[10.5rem] rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          <Link
            role="menuitem"
            to={`/transport/orders/${orderId}`}
            className="block px-3 py-2 text-right text-sm text-slate-700 hover:bg-slate-50"
            onClick={() => setOpen(false)}
          >
            فتح أمر النقل
          </Link>
          <Link
            role="menuitem"
            to={`/transport/orders/${orderId}`}
            className="block px-3 py-2 text-right text-sm text-slate-700 hover:bg-slate-50"
            onClick={() => setOpen(false)}
          >
            عرض الرحلات
          </Link>
        </div>
      )}
    </div>
  )
}

function OrdersEmptyState({
  canCreate,
  onGoToWorkQueue,
}: {
  canCreate: boolean
  onGoToWorkQueue: () => void
}) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="font-semibold text-slate-700">لا توجد أوامر نقل</p>
      {canCreate && (
        <button type="button" onClick={onGoToWorkQueue} className="btn-primary btn-sm mt-3">
          <ClipboardList className="h-3.5 w-3.5" />
          الذهاب إلى قائمة العمل
        </button>
      )}
    </div>
  )
}

function MobileOrdersSkeleton() {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="space-y-2 px-3 py-3">
          <div className="h-4 w-40 animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-48 animate-pulse rounded bg-slate-100" />
        </div>
      ))}
    </div>
  )
}

function RouteLabel({ pickup, delivery }: { pickup: string; delivery: string }) {
  return (
    <p className="text-sm font-medium leading-5 text-slate-800">
      <span>{pickup}</span>
      <span className="mx-1.5 text-slate-400">←</span>
      <span>{delivery}</span>
    </p>
  )
}

function formatOrdersCount(total: number): string {
  if (total === 1) return 'أمر واحد'
  return `${total} أوامر`
}

function getOrderTransactionLabel(order: TransportOrder): string {
  return (
    order.shipment?.transaction_number?.trim() ||
    order.shipment?.shipment_number?.trim() ||
    '—'
  )
}

function getOrderRouteLabel(order: TransportOrder): { pickup: string; delivery: string } {
  return {
    pickup:
      formatTransportCityName(order.pickup_city) ||
      formatTransportCityName(order.pickup?.city) ||
      'غير محدد',
    delivery:
      formatTransportCityName(order.delivery_city) ||
      formatTransportCityName(order.delivery?.city) ||
      'غير محدد',
  }
}

function formatOrderListPrice(
  amount: string | number | null | undefined,
  currencyCode?: string | null
): string {
  if (amount === null || amount === undefined || amount === '') return '—'
  const numeric = typeof amount === 'number' ? amount : Number.parseFloat(String(amount))
  if (Number.isNaN(numeric)) return '—'
  const formatted = numeric.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(numeric) ? 0 : 2,
    maximumFractionDigits: 2,
  })
  const code = currencyCode?.trim()
  const suffix = !code || code === 'SAR' ? 'ر.س' : code
  return `${formatted} ${suffix}`
}
