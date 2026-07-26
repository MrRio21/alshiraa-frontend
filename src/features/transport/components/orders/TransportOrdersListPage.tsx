import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, ClipboardList } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { useTransportOrders } from '../../hooks/useTransportOrders'
import {
  TRANSPORT_BILLING_STATUS_FILTER_OPTIONS,
  TRANSPORT_EXECUTION_TYPE_FILTER_OPTIONS,
  TRANSPORT_ORDER_SORT_OPTIONS,
  TRANSPORT_ORDER_STATUS_FILTER_OPTIONS,
} from '../../constants/transportOrder.constants'
import {
  formatTransportDate,
  getTransportOrderAvailableActions,
} from '../../utils/transportOrder.helpers'
import {
  TransportBillingStatusBadge,
  TransportOrderStatusBadge,
} from './TransportOrderStatusBadge'
import type { TransportOrderListParams } from '../../types/transportOrder.type'

export function TransportOrdersListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [billingStatus, setBillingStatus] = useState('')
  const [executionType, setExecutionType] = useState('')
  const [clientId, setClientId] = useState('')
  const [shipmentId, setShipmentId] = useState('')
  const [readyOnly, setReadyOnly] = useState(false)
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const params: TransportOrderListParams = {
    page,
    per_page: 10,
    search: search || undefined,
    status: status !== '' ? Number(status) : undefined,
    billing_status: billingStatus !== '' ? Number(billingStatus) : undefined,
    execution_type: executionType !== '' ? Number(executionType) : undefined,
    client_id: clientId ? Number(clientId) : undefined,
    shipment_id: shipmentId ? Number(shipmentId) : undefined,
    ready: readyOnly || undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
  }

  const { data, isLoading, error } = useTransportOrders(params)
  const orders = getPaginatedItems(data)
  const total = getTotalCount(data)

  const permissions = {
    canView: hasPermission('transport-orders.show'),
    canCreate: hasPermission('transport-orders.store'),
    canUpdate: hasPermission('transport-orders.update'),
    canAssign: hasPermission('transport-orders.assign'),
    canCancel: hasPermission('transport-orders.cancel'),
    canViewBilling: hasPermission('transport-orders.show'),
  }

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
          <h1 className="text-xl font-bold text-slate-800">طلبات النقل</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة طلبات النقل — {total} سجل</p>
        </div>
        <Can permission="transport-orders.store">
          <Link to="/transport/orders/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              طلب جديد
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="relative max-w-md flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="بحث برقم الطلب أو مرجع الشحنة..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className="input max-w-[160px]"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_ORDER_STATUS_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          className="input max-w-[180px]"
          value={billingStatus}
          onChange={(event) => {
            setBillingStatus(event.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_BILLING_STATUS_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          className="input max-w-[160px]"
          value={executionType}
          onChange={(event) => {
            setExecutionType(event.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_EXECUTION_TYPE_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <input
          className="input max-w-[120px]"
          placeholder="معرّف العميل"
          value={clientId}
          onChange={(event) => {
            setClientId(event.target.value)
            setPage(1)
          }}
          dir="ltr"
        />
        <input
          className="input max-w-[120px]"
          placeholder="معرّف الشحنة"
          value={shipmentId}
          onChange={(event) => {
            setShipmentId(event.target.value)
            setPage(1)
          }}
          dir="ltr"
        />
        <label className="flex items-center gap-2 text-sm text-slate-600 whitespace-nowrap">
          <input
            type="checkbox"
            checked={readyOnly}
            onChange={(event) => {
              setReadyOnly(event.target.checked)
              setPage(1)
            }}
          />
          جاهز فقط
        </label>
        <select
          className="input max-w-[160px]"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
        >
          {TRANSPORT_ORDER_SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          className="input max-w-[120px]"
          value={sortDir}
          onChange={(event) => setSortDir(event.target.value as 'asc' | 'desc')}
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
                <th className="table-header-cell">رقم الطلب</th>
                <th className="table-header-cell">الشحنة</th>
                <th className="table-header-cell">الحاوية</th>
                <th className="table-header-cell">العميل</th>
                <th className="table-header-cell">المسؤول</th>
                <th className="table-header-cell">حالة الطلب</th>
                <th className="table-header-cell">الفوترة</th>
                <th className="table-header-cell">تاريخ الإنشاء</th>
                <th className="table-header-cell w-32">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={9} />
              ) : orders.length === 0 ? (
                <EmptyState
                  title="لا توجد طلبات نقل"
                  description="أنشئ طلب نقل جديد للبدء"
                  icon={ClipboardList}
                  colSpan={9}
                  action={
                    permissions.canCreate
                      ? {
                          label: 'إنشاء طلب',
                          onClick: () => navigate('/transport/orders/create'),
                        }
                      : undefined
                  }
                />
              ) : (
                orders.map((order) => {
                  const actions = getTransportOrderAvailableActions(order, permissions)
                  return (
                    <tr key={order.id} className="table-row">
                      <td className="table-cell font-mono text-sm" dir="ltr">
                        {order.order_number}
                      </td>
                      <td className="table-cell text-sm" dir="ltr">
                        {order.shipment?.transaction_number ?? '—'}
                      </td>
                      <td className="table-cell text-sm" dir="ltr">
                        {order.container?.container_number ?? '—'}
                      </td>
                      <td className="table-cell">{order.client?.name ?? '—'}</td>
                      <td className="table-cell">{order.assigned_to_user?.name ?? '—'}</td>
                      <td className="table-cell">
                        <TransportOrderStatusBadge
                          status={order.status}
                          label={order.status_label}
                        />
                      </td>
                      <td className="table-cell">
                        <TransportBillingStatusBadge
                          status={order.billing_status}
                          label={order.billing_status_label}
                        />
                      </td>
                      <td className="table-cell text-sm">{formatTransportDate(order.created_at)}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1">
                          {permissions.canView && (
                            <Link to={`/transport/orders/${order.id}`}>
                              <button
                                type="button"
                                className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                                title="عرض"
                              >
                                عرض
                              </button>
                            </Link>
                          )}
                          {actions.canEdit && (
                            <Link to={`/transport/orders/${order.id}/edit`}>
                              <button
                                type="button"
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                                title="تعديل"
                              >
                                تعديل
                              </button>
                            </Link>
                          )}
                          {!permissions.canView && !actions.canEdit && '—'}
                        </div>
                      </td>
                    </tr>
                  )
                })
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
