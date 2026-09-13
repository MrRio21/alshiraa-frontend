import { useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, FileText, RotateCcw, Search } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useTransportOrders } from '@/features/transport/hooks/useTransportOrders'
import { TransportOrderStatusBadge } from '@/features/transport/components/orders/TransportOrderStatusBadge'
import { formatTransportMoney } from '@/features/transport/utils/transportOrder.helpers'
import type { TransportOrderListParams, TransportOrderStatus } from '@/features/transport/types/transportOrder.type'
import { useFinanceTransportInvoiceAccess } from '../hooks/useFinanceTransportInvoiceAccess'
import { TransportInvoicePermissionGap } from './TransportInvoicePermissionGap'
import { formatFinancePartyName } from '../utils/clientInvoiceDisplay'
import { hideCols } from '@/components/shared/listTableVisibility'
import { t } from '@/i18n/t'

export function TransportInvoicingPage() {
  const access = useFinanceTransportInvoiceAccess()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const params: TransportOrderListParams = {
    page,
    per_page: 15,
    search: search || undefined,
    status: 'completed' as TransportOrderStatus,
    sort_by: 'created_at',
    sort_dir: 'desc',
  }

  const { data, isLoading, isError, error, refetch } = useTransportOrders(
    params,
    access.canIndexOrders
  )
  const orders = getPaginatedItems(data)

  if (isError) {
    const isForbidden = axios.isAxiosError(error) && error.response?.status === 403
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className={`h-12 w-12 ${isForbidden ? 'text-amber-500' : 'text-red-500'}`} />
        <p className={`font-medium ${isForbidden ? 'text-amber-800' : 'text-red-600'}`}>
          {isForbidden
            ? t('ليس لديك صلاحية لعرض أوامر النقل')
            : t('حدث خطأ في تحميل أوامر النقل')}
        </p>
        {!isForbidden && (
          <p className="text-sm text-slate-500">{getErrorMessage(error, t('تعذر تحميل البيانات'))}</p>
        )}
        <button type="button" onClick={() => refetch()} className="btn-primary">
          <RotateCcw className="h-4 w-4" />
          
          {t('إعادة المحاولة')}
        </button>
      </div>
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <FileText className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('فوترة النقل')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            
            {t('إصدار فاتورة النقل يدوياً لأوامر مكتملة — الجاهزية من النظام فقط')}
          </p>
        </div>
      </div>

      {access.hasReadGap && (
        <TransportInvoicePermissionGap missingPermissions={access.missingReadPermissions} />
      )}

      {access.canIndexOrders && (
        <>
          <p className="text-xs text-slate-500">
            
            {t('لا توجد واجهة خلفية لقائمة «الجاهز للفوترة» فقط. تُعرض أوامر النقل المكتملة من القائمة الحالية، وتُقيَّم الجاهزية عند فتح الأمر.')}
          </p>

          <div className="card px-4 py-3">
            <div className="list-filter-search max-w-md">
              <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                className="input pe-9"
                placeholder={t('بحث برقم الأمر أو الشحنة...')}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>
          </div>

          <div className="table-container">
            <div className="overflow-x-auto">
              <table className={`w-full table-sticky-actions ${hideCols({ 4: 'xl' })}`}>
                <thead className="table-header">
                  <tr>
                    <th className="table-header-cell">{t('رقم الأمر')}</th>
                    <th className="table-header-cell">{t('رقم المعاملة')}</th>
                    <th className="table-header-cell">{t('العميل')}</th>
                    <th className="table-header-cell">{t('سعر العميل')}</th>
                    <th className="table-header-cell">{t('حالة الأمر')}</th>
                    <th className="table-header-cell">{t('الإجراء')}</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <TableSkeleton rows={8} cols={6} />
                  ) : orders.length === 0 ? (
                    <EmptyState
                      title={t('لا توجد أوامر مكتملة')}
                      description={t('ستظهر هنا أوامر النقل المكتملة عند توفر صلاحية عرض القائمة')}
                      icon={FileText}
                      colSpan={6}
                    />
                  ) : (
                    orders.map((order) => (
                      <tr key={order.id} className="table-row">
                        <td className="table-cell font-mono text-sm" dir="ltr">
                          {order.order_number}
                        </td>
                        <td className="table-cell text-sm" dir="ltr">
                          {order.shipment?.transaction_number ??
                            order.shipment?.shipment_number ??
                            (order.shipment_id ? `#${order.shipment_id}` : '—')}
                        </td>
                        <td className="table-cell">{formatFinancePartyName(order.client)}</td>
                        <td className="table-cell text-sm">
                          {formatTransportMoney(order.customer_price, order.currency_code)}
                        </td>
                        <td className="table-cell">
                          <TransportOrderStatusBadge
                            status={order.status}
                            label={order.status_label}
                          />
                        </td>
                        <td className="table-cell">
                          {access.canShowOrder ? (
                            <Link
                              to={`/finance/transport-invoices/${order.id}`}
                              className="text-navy-700 hover:underline text-sm font-medium"
                            >
                              
                              {t('فتح للفوترة')}
                            </Link>
                          ) : (
                            <span className="text-xs text-amber-800">{t('لا توجد صلاحية عرض الأمر')}</span>
                          )}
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
        </>
      )}
    </div>
  )
}
