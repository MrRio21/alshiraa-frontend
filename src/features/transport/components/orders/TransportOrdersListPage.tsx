import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Anchor, ArrowDown, ArrowUp, ArrowUpDown, ClipboardList, Play } from 'lucide-react'
import { RowActionsMenu } from '@/components/shared/RowActionsMenu'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import {
  TRANSPORT_ORDER_PERMISSIONS,
  TRANSPORT_ORDER_PRIORITY_OPTIONS,
  TRANSPORT_ORDER_SORT_OPTIONS,
  TRANSPORT_ORDER_STATUS_FILTER_OPTIONS,
} from '../../constants/transportOrder.constants'
import { TRANSPORT_WORK_QUEUE_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { useTransportOrders } from '../../hooks/useTransportOrders'
import { useTransportWorkQueue } from '../../hooks/useTransportWorkQueue'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import { canEditTransportOrderDefaults, formatTransportDate } from '../../utils/transportOrder.helpers'
import { planningPlace } from '../../utils/planningPlace.helpers'
import type { TransportOrder, TransportOrderListParams, TransportOrderStatus } from '../../types/transportOrder.type'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import { StartTransportOrderDialog } from './StartTransportOrderDialog'
import { ShipmentModeBadge } from '../shared/ShipmentModeBadge'
import { ContainerReturnDate } from '../shared/ContainerReturnDate'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '../shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '../shared/TransportListFilters'
import { t } from '@/i18n/t'
import { MobilePendingShipmentCard, PendingShipmentTableRow } from './PendingShipmentRows'
import {
  ContainerCountCell,
  LtrText,
  PriorityBadge,
  ReferenceText,
} from './ordersListParts'
import { URGENT_FIRST_CELL, URGENT_ROW, isUrgentPriority } from '../../utils/transportOrderPriority'

const TABLE_COLS = 11
/** Status filter value for shipments that have no transport order yet. */
const NO_ORDER_STATUS = 'no_order'
const LIST_STATUS_FILTER_OPTIONS = [
  TRANSPORT_ORDER_STATUS_FILTER_OPTIONS[0],
  { value: NO_ORDER_STATUS, label: 'بدون أمر نقل (جديد)' },
  ...TRANSPORT_ORDER_STATUS_FILTER_OPTIONS.slice(1),
]
/** New shipments listed above the orders on page 1 (the filters still apply). */
const PENDING_ON_FIRST_PAGE = 50
type SortDir = 'asc' | 'desc'

/** One select for field + direction (mobile has no column headers to click). */
const SORT_CHOICES = TRANSPORT_ORDER_SORT_OPTIONS.flatMap((option) => [
  { value: `${option.value}:desc`, label: `${option.label} · تنازلي` },
  { value: `${option.value}:asc`, label: `${option.label} · تصاعدي` },
])

export function TransportOrdersListPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [startOpen, setStartOpen] = useState(false)

  const canSeeQueue = useAuthStore((state) => state.hasPermission(TRANSPORT_WORK_QUEUE_PERMISSIONS.index))
  const onlyPending = status === NO_ORDER_STATUS

  const params: TransportOrderListParams = {
    page,
    per_page: 10,
    search: search || undefined,
    status: (status || undefined) as TransportOrderStatus | undefined,
    priority: priority === '' ? undefined : Number(priority),
    client_id: clientId ?? undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
  }

  const ordersQuery = useTransportOrders(params, !onlyPending)

  // Shipments saved without a transport order show up here straight away:
  // above the orders on page 1, or on their own under "بدون أمر نقل".
  const showPending = canSeeQueue && (onlyPending || (status === '' && page === 1))
  const pendingQuery = useTransportWorkQueue(
    {
      tab: 'new',
      page: onlyPending ? page : 1,
      per_page: onlyPending ? 10 : PENDING_ON_FIRST_PAGE,
      search: search || undefined,
      priority: priority === '' ? undefined : Number(priority),
      client_id: clientId ?? undefined,
    },
    showPending
  )
  const pending = showPending ? sortPendingByPriority(getPaginatedItems(pendingQuery.data)) : []

  const data = onlyPending ? pendingQuery.data : ordersQuery.data
  const isLoading = onlyPending ? pendingQuery.isLoading : ordersQuery.isLoading
  const error = onlyPending ? pendingQuery.error : ordersQuery.error
  const orders = onlyPending ? [] : getPaginatedItems(ordersQuery.data)
  const isEmpty = orders.length === 0 && pending.length === 0
  const defaultSort = sortBy === 'created_at' && sortDir === 'desc'
  const statusLabel = LIST_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const priorityLabel = TRANSPORT_ORDER_PRIORITY_OPTIONS.find((option) => String(option.value) === priority)?.label
  const sortLabel = TRANSPORT_ORDER_SORT_OPTIONS.find((option) => option.value === sortBy)?.label
  const filterChips = [
    status && statusLabel ? { key: 'status', label: t(statusLabel) } : null,
    priority !== '' && priorityLabel ? { key: 'priority', label: `${t('الأولوية')}: ${t(priorityLabel)}` } : null,
    clientId ? { key: 'clientId', label: t('عميل محدد') } : null,
    !defaultSort && sortLabel
      ? { key: 'sort', label: `${t(sortLabel)} · ${sortDir === 'asc' ? t('تصاعدي') : t('تنازلي')}` }
      : null,
  ].filter((chip): chip is { key: string; label: string } => Boolean(chip))
  const hasFilters = Boolean(search || filterChips.length)

  function applySort(field: string, dir: SortDir) {
    setSortBy(field)
    setSortDir(dir)
    setPage(1)
  }

  /** Header click: a new column starts descending; the same column flips. */
  function toggleSort(field: string) {
    if (sortBy === field) applySort(field, sortDir === 'desc' ? 'asc' : 'desc')
    else applySort(field, 'desc')
  }

  function clearFilter(key: string) {
    if (key === 'status') setStatus('')
    else if (key === 'priority') setPriority('')
    else if (key === 'clientId') setClientId(null)
    else if (key === 'sort') applySort('created_at', 'desc')
    setPage(1)
  }

  function resetFilters() {
    setStatus('')
    setPriority('')
    setClientId(null)
    applySort('created_at', 'desc')
  }

  if (error) {
    return (
      <div className="px-1 py-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  const sortHeader = (field: string, label: string) => (
    <SortableHeader field={field} label={label} sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
  )

  return (
    <TransportListPageLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[17px] font-semibold leading-tight text-slate-900">{t('أوامر النقل')}</h1>
          <p className="mt-0.5 text-[12px] text-slate-500">{t('سجل أوامر النقل حسب المعاملة')}</p>
        </div>
        <Can permission={TRANSPORT_ORDER_PERMISSIONS.store}>
          <button type="button" onClick={() => setStartOpen(true)} className="btn-primary btn-sm shrink-0">
            <ClipboardList className="h-3.5 w-3.5" />
            {t('إنشاء أمر نقل')}
          </button>
        </Can>
      </div>
      <StartTransportOrderDialog open={startOpen} onOpenChange={setStartOpen} />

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
        <TransportFilterField label={t('الأولوية')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[96px]')}
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value)
              setPage(1)
            }}
            aria-label={t('الأولوية')}
            data-testid="orders-priority-filter"
          >
            <option value="">{t('الكل')}</option>
            {TRANSPORT_ORDER_PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={String(option.value)}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
        <TransportFilterField label={t('العميل')} className="col-span-2 sm:col-span-1">
          <div className="lg:w-[160px]">
            <ClientSelect
              activity="transport"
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
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[170px]')}
            value={`${sortBy}:${sortDir}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(':')
              applySort(field, dir === 'asc' ? 'asc' : 'desc')
            }}
            aria-label={t('الترتيب')}
            data-testid="orders-sort-select"
          >
            {SORT_CHOICES.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {t(choice.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
      </TransportListFilters>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)] md:overflow-x-auto">
        <div className="md:hidden">
          {isLoading ? (
            <MobileOrdersSkeleton />
          ) : isEmpty ? (
            <OrdersEmptyState hasFilters={hasFilters} onCreate={() => setStartOpen(true)} />
          ) : (
            <div className="divide-y divide-slate-100">
              {pending.map((item) => (
                <MobilePendingShipmentCard key={`shipment-${item.shipment_id}`} item={item} />
              ))}
              {orders.map((order) => (
                <MobileOrderCard key={order.id} order={order} />
              ))}
            </div>
          )}
        </div>

        <div className="hidden md:block">
          <table className="w-full" data-testid="orders-table">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <HeaderCell>{t('رقم المعاملة')}</HeaderCell>
                <HeaderCell>{sortHeader('order_number', t('رقم الأمر'))}</HeaderCell>
                <HeaderCell>{t('رقم البوليصة')}</HeaderCell>
                <HeaderCell>{t('العميل')}</HeaderCell>
                <HeaderCell>{t('الشحنة')}</HeaderCell>
                <HeaderCell>{t('عدد الحاويات')}</HeaderCell>
                <HeaderCell>{t('رجوع الحاويات')}</HeaderCell>
                <HeaderCell>{t('المسار')}</HeaderCell>
                <HeaderCell>{sortHeader('status', t('الحالة'))}</HeaderCell>
                <HeaderCell>{sortHeader('created_at', t('تاريخ الإنشاء'))}</HeaderCell>
                <th className="whitespace-nowrap px-3 py-2.5 text-end text-[11px] font-semibold tracking-wide text-slate-500">
                  {t('الإجراء')}
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <OrdersTableSkeleton />
              ) : isEmpty ? (
                <tr>
                  <td colSpan={TABLE_COLS}>
                    <OrdersEmptyState hasFilters={hasFilters} onCreate={() => setStartOpen(true)} />
                  </td>
                </tr>
              ) : (
                <>
                  {pending.map((item) => (
                    <PendingShipmentTableRow key={`shipment-${item.shipment_id}`} item={item} />
                  ))}
                  {orders.map((order) => (
                    <OrderTableRow key={order.id} order={order} />
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>
        {!isLoading && (onlyPending ? pending.length > 0 : orders.length > 0) ? (
          <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
        ) : null}
      </div>
    </TransportListPageLayout>
  )
}

/* ------------------------------------------------------------------ */

function HeaderCell({ children }: { children: ReactNode }) {
  return (
    <th className="whitespace-nowrap px-3 py-2.5 text-start text-[11px] font-semibold tracking-wide text-slate-500">
      {children}
    </th>
  )
}

function SortableHeader({
  field,
  label,
  sortBy,
  sortDir,
  onSort,
}: {
  field: string
  label: string
  sortBy: string
  sortDir: SortDir
  onSort: (field: string) => void
}) {
  const active = sortBy === field
  const Icon = !active ? ArrowUpDown : sortDir === 'desc' ? ArrowDown : ArrowUp
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={cn(
        'inline-flex items-center gap-1 rounded hover:text-navy-700',
        active ? 'text-navy-800' : 'text-slate-500'
      )}
      aria-sort={active ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none'}
      data-testid={`orders-sort-${field}`}
    >
      {label}
      <Icon className={cn('h-3 w-3', active ? 'opacity-100' : 'opacity-40')} />
    </button>
  )
}

/** Urgent first, then high; the API order is kept inside each level. */
function sortPendingByPriority(items: TransportWorkQueueItem[]): TransportWorkQueueItem[] {
  return [...items].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))
}

function OrderIdentityCell({ order }: { order: TransportOrder }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <OrderTransactionLink order={order} />
      <PriorityBadge priority={order.priority} />
    </div>
  )
}

function OrderTableRow({ order }: { order: TransportOrder }) {
  const blNumber = getOrderBlNumber(order)
  const clientName = getOrderClientName(order)
  const action = getOrderPrimaryAction(order)
  const urgent = isUrgentPriority(order.priority)

  return (
    <tr
      className={cn(
        'group border-b border-slate-100 transition-colors last:border-b-0',
        urgent ? URGENT_ROW : 'hover:bg-navy-50/40'
      )}
      data-urgent={urgent || undefined}
    >
      <td className={cn('h-14 px-3 align-middle text-start', urgent && URGENT_FIRST_CELL)}>
        <OrderIdentityCell order={order} />
      </td>
      <td className="h-14 px-3 align-middle text-start" data-testid="order-number-cell">
        <ReferenceText value={order.order_number} />
      </td>
      <td className="h-14 px-3 align-middle text-start">
        <ReferenceText value={blNumber} />
      </td>
      <td
        className={cn(
          'h-14 max-w-[10rem] truncate px-3 align-middle font-medium text-slate-800',
          urgent ? 'text-[14px]' : 'text-[13px]'
        )}
        title={clientName}
      >
        {clientName}
      </td>
      <td className="h-14 px-3 align-middle">
        <ShipmentModeBadge mode={order.shipment?.shipment_mode} />
      </td>
      <td className="h-14 px-3 align-middle">
        <ContainerCountCell
          isContainerCargo={order.shipment?.cargo_form === 'container'}
          count={getOrderContainerCount(order)}
        />
      </td>
      <td className="h-14 px-3 align-middle">
        <ContainerReturnDate date={order.containers_return_due_date} mixed={order.containers_return_due_mixed} />
      </td>
      <td className="h-14 max-w-[16rem] px-3 align-middle">
        <RouteLabel order={order} />
      </td>
      <td className="h-14 px-3 align-middle">
        <TransportOrderStatusBadge status={order.status} label={order.status_label} />
      </td>
      <td className="h-14 whitespace-nowrap px-3 align-middle text-[12px] text-slate-500">
        {formatTransportDate(order.created_at)}
      </td>
      <td className="h-14 px-3 align-middle">
        <div className="flex items-center justify-end gap-1 whitespace-nowrap">
          <OrderPrimaryActionLink action={action} />
          <OrderRowOverflow order={order} />
        </div>
      </td>
    </tr>
  )
}

function MobileOrderCard({ order }: { order: TransportOrder }) {
  const blNumber = getOrderBlNumber(order)
  const clientName = getOrderClientName(order)
  const action = getOrderPrimaryAction(order)
  const urgent = isUrgentPriority(order.priority)

  return (
    <div className={cn('space-y-2 px-3 py-3', urgent && 'bg-red-50/60')}>
      <div className="flex items-start justify-between gap-2">
        <OrderIdentityCell order={order} />
        <TransportOrderStatusBadge status={order.status} label={order.status_label} />
      </div>
      <ReferenceText value={order.order_number} />
      {blNumber ? (
        <LtrText className="truncate text-[12.5px] text-slate-600" title={blNumber}>
          {blNumber}
        </LtrText>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-700">
        <span className="truncate">{clientName}</span>
        <span className="text-slate-300">·</span>
        <ShipmentModeBadge mode={order.shipment?.shipment_mode} />
        <ContainerCountCell
          isContainerCargo={order.shipment?.cargo_form === 'container'}
          count={getOrderContainerCount(order)}
        />
      </div>
      {order.containers_return_due_date ? (
        <ContainerReturnDate date={order.containers_return_due_date} mixed={order.containers_return_due_mixed} />
      ) : null}
      <RouteLabel order={order} />
      <p className="text-[12px] text-slate-500">{formatTransportDate(order.created_at)}</p>
      <div className="flex items-center justify-between pt-0.5">
        <OrderPrimaryActionLink action={action} />
        <OrderRowOverflow order={order} />
      </div>
    </div>
  )
}

/**
 * The row's main action. Rows repeat, so it is a quiet navy outline — the red
 * primary style stays for the page's single main action ("إنشاء أمر نقل").
 */
function OrderPrimaryActionLink({ action }: { action: OrderPrimaryAction }) {
  return (
    <Link
      to={action.to}
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 text-[12px] font-medium',
        action.kind === 'workspace'
          ? 'border border-navy-200 bg-white text-navy-700 hover:border-navy-300 hover:bg-navy-50'
          : 'text-slate-700 hover:bg-slate-100'
      )}
      data-testid="order-row-action"
    >
      {action.kind === 'workspace' ? <Play className="h-3 w-3" /> : null}
      {t(action.label)}
    </Link>
  )
}

function OrderRowOverflow({ order }: { order: TransportOrder }) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const action = getOrderPrimaryAction(order)
  const detailsPath = `/transport/orders/${order.id}`
  const shipmentId = order.shipment_id ?? order.shipment?.id ?? null
  const showDetails = action.to !== detailsPath
  const showEdit =
    hasPermission(TRANSPORT_ORDER_PERMISSIONS.update) && canEditTransportOrderDefaults(order.status)
  const showShipment = Boolean(shipmentId) && hasPermission(TRANSPORT_WORK_QUEUE_PERMISSIONS.show)

  if (!showDetails && !showEdit && !showShipment) return null

  const itemClass = 'block px-3 py-1.5 text-start text-[13px] text-slate-700 hover:bg-slate-50'

  return (
    <RowActionsMenu label={t('إجراءات إضافية')}>
      {(close) => (
        <>
          {showDetails ? (
            <Link role="menuitem" to={detailsPath} className={itemClass} onClick={close}>
              {t('تفاصيل أمر النقل')}
            </Link>
          ) : null}
          {showEdit ? (
            <Link role="menuitem" to={`/transport/orders/${order.id}/edit`} className={itemClass} onClick={close}>
              {t('تعديل بيانات النقل')}
            </Link>
          ) : null}
          {showShipment ? (
            <Link role="menuitem" to={`/transport/shipments/${shipmentId}/edit`} className={itemClass} onClick={close}>
              {t('بيانات الشحنة والمرفقات')}
            </Link>
          ) : null}
        </>
      )}
    </RowActionsMenu>
  )
}

function OrdersEmptyState({ hasFilters, onCreate }: { hasFilters: boolean; onCreate: () => void }) {
  return (
    <div className="px-4 py-8 text-center">
      <p className="text-[13px] font-medium text-slate-600">
        {hasFilters ? t('لا توجد أوامر نقل مطابقة') : t('لا توجد أوامر نقل')}
      </p>
      <Can permission={TRANSPORT_ORDER_PERMISSIONS.store}>
        <button type="button" onClick={onCreate} className="btn-primary btn-sm mt-3">
          <ClipboardList className="h-3.5 w-3.5" />
          {t('إنشاء أمر نقل')}
        </button>
      </Can>
    </div>
  )
}

function OrdersTableSkeleton() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, index) => (
        <tr key={index} className="border-b border-slate-100">
          {Array.from({ length: TABLE_COLS }).map((__, col) => (
            <td key={col} className="h-14 px-3 align-middle">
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

/** Place-first route: a port pickup shows the port, not only its city. */
function RouteLabel({ order }: { order: TransportOrder }) {
  const pickup = planningPlace({ ...order.pickup, city: order.pickup?.city ?? order.pickup_city })
  const delivery = planningPlace({ ...order.delivery, city: order.delivery?.city ?? order.delivery_city })
  const pickupText = pickup.primary ?? t('غير محدد')
  const deliveryText = delivery.primary ?? t('غير محدد')
  return (
    <p
      className="flex min-w-0 items-center text-[13px] leading-5 text-slate-700"
      title={`${pickupText} → ${deliveryText}`}
      data-testid="order-route"
    >
      {pickup.isPort ? <Anchor className="me-1 h-3 w-3 shrink-0 text-sky-700" /> : null}
      <span className="truncate">{pickupText}</span>
      <span className="mx-1 shrink-0 text-slate-300">←</span>
      <span className="truncate">{deliveryText}</span>
    </p>
  )
}

function OrderTransactionLink({ order }: { order: TransportOrder }) {
  const label = getOrderTransactionLabel(order)
  return (
    <Link
      to={`/transport/orders/${order.id}`}
      className={cn(
        'inline-block max-w-[10rem] truncate font-bold hover:underline',
        isUrgentPriority(order.priority) ? 'text-[15px] text-brand-red-dark' : 'text-sm text-navy-700'
      )}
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

/** Container count straight from the list payload (`containers_count`). */
function getOrderContainerCount(order: TransportOrder): number {
  return order.containers_count ?? order.containers?.length ?? 0
}

type OrderPrimaryAction = {
  label: string
  to: string
  kind: 'workspace' | 'details'
}

function getOrderPrimaryAction(order: TransportOrder): OrderPrimaryAction {
  const isActive = order.status !== 'completed' && order.status !== 'cancelled'
  if (isSeaContainerCargo(null, order) && isActive) {
    return { label: t('فتح التشغيل'), to: transportContainerWorkspacePath(order.id), kind: 'workspace' }
  }
  return { label: t('عرض التفاصيل'), to: `/transport/orders/${order.id}`, kind: 'details' }
}
