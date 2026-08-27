import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, ClipboardList } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useAuthStore } from '@/store/authStore'
import { useTransportOrders } from '../../hooks/useTransportOrders'
import {
  TRANSPORT_ORDER_SORT_OPTIONS,
  TRANSPORT_ORDER_STATUS_FILTER_OPTIONS,
} from '../../constants/transportOrder.constants'
import { formatTransportMoney } from '../../utils/transportOrder.helpers'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import type { TransportOrderListParams, TransportOrderStatus } from '../../types/transportOrder.type'

export function TransportOrdersListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [shipmentId, setShipmentId] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const params: TransportOrderListParams = {
    page,
    per_page: 10,
    search: search || undefined,
    status: (status || undefined) as TransportOrderStatus | undefined,
    client_id: clientId ?? undefined,
    shipment_id: shipmentId ? Number(shipmentId) : undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
  }

  const { data, isLoading, error } = useTransportOrders(params)
  const orders = getPaginatedItems(data)
  const total = getTotalCount(data)

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>حدث خطأ في تحميل البيانات</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">أوامر النقل</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة أوامر النقل — {total} سجل</p>
        </div>
        <Can permission="transport-orders.store">
          <Link to="/transport/work-queue">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              أمر جديد
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="relative max-w-md flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="البحث..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className="input max-w-[160px]"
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
        <div className="min-w-[180px]">
          <ClientSelect
            value={clientId}
            onChange={(id) => {
              setClientId(id)
              setPage(1)
            }}
            allowEmpty
            emptyLabel="كل العملاء"
          />
        </div>
        <input
          className="input max-w-[140px]"
          placeholder="رقم الشحنة"
          value={shipmentId}
          onChange={(e) => {
            setShipmentId(e.target.value)
            setPage(1)
          }}
        />
        <select
          className="input max-w-[160px]"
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
          className="input max-w-[100px]"
          value={sortDir}
          onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')}
        >
          <option value="desc">تنازلي</option>
          <option value="asc">تصاعدي</option>
        </select>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">رقم الأمر</th>
                <th className="table-header-cell">الشحنة</th>
                <th className="table-header-cell">العميل</th>
                <th className="table-header-cell">المسار</th>
                <th className="table-header-cell">السعر</th>
                <th className="table-header-cell">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={6} />
              ) : orders.length === 0 ? (
                <EmptyState
                  title="لا توجد أوامر نقل"
                  description="أنشئ أمر النقل من قائمة العمل بعد تحويل الشحنة إلى النقل"
                  icon={ClipboardList}
                  colSpan={6}
                  action={
                    hasPermission('transport-orders.store')
                      ? {
                          label: 'قائمة العمل',
                          onClick: () => navigate('/transport/work-queue'),
                        }
                      : undefined
                  }
                />
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="table-row">
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      <Link
                        to={`/transport/orders/${order.id}`}
                        className="text-navy-700 hover:underline"
                      >
                        {order.order_number}
                      </Link>
                    </td>
                    <td className="table-cell text-sm" dir="ltr">
                      {order.shipment?.shipment_number ??
                        order.shipment?.transaction_number ??
                        order.shipment_id ??
                        '—'}
                    </td>
                    <td className="table-cell">
                      {order.client?.name_ar ?? order.client?.name ?? '—'}
                    </td>
                    <td className="table-cell text-sm">
                      {(order.pickup_city?.name_ar ?? '—') +
                        ' ← ' +
                        (order.delivery_city?.name_ar ?? '—')}
                    </td>
                    <td className="table-cell text-sm">
                      {formatTransportMoney(order.customer_price, order.currency_code)}
                    </td>
                    <td className="table-cell">
                      <TransportOrderStatusBadge
                        status={order.status}
                        label={order.status_label}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && orders.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
