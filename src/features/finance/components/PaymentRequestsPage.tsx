import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, RotateCcw, Wallet } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { Can } from '@/components/shared/Can'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { PaymentRequestTable } from './PaymentRequestTable'
import { PaymentRequestDetailSheet } from './PaymentRequestDetailSheet'
import { MarkPaidDialog } from './MarkPaidDialog'
import {
  PAYMENT_REQUESTS_SHOW_PERMISSION,
  PAYMENT_REQUESTS_UPDATE_PERMISSION,
  usePaymentRequest,
  usePaymentRequests,
} from '../hooks/usePaymentRequests'
import { usePaymentRequestShipments } from '../hooks/usePaymentRequestShipments'
import { paymentRequestShipmentId } from '../utils/paymentRequestDisplay'
import type { PaymentRequest } from '../types/paymentRequest.type'

export function PaymentRequestsPage() {
  const [page, setPage] = useState(1)
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedId = Number(searchParams.get('request') ?? '')
  const [selected, setSelected] = useState<PaymentRequest | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [paidOpen, setPaidOpen] = useState(false)
  const canUpdate = useAuthStore((state) => state.hasPermission(PAYMENT_REQUESTS_UPDATE_PERMISSION))
  const canShow = useAuthStore((state) => state.hasPermission(PAYMENT_REQUESTS_SHOW_PERMISSION))

  const { data, isLoading, isError, error, refetch } = usePaymentRequests({
    status: 'pending',
    page,
    per_page: 20,
  })
  const rows = getPaginatedItems(data)
  const shipmentsById = usePaymentRequestShipments(rows)

  const { data: openedRequest } = usePaymentRequest(
    Number.isFinite(requestedId) && requestedId > 0 ? requestedId : undefined,
    canShow
  )

  useEffect(() => {
    if (!openedRequest) return
    setSelected(openedRequest)
    setDetailOpen(true)
  }, [openedRequest])

  const openDetail = (request: PaymentRequest) => {
    setSelected(request)
    setDetailOpen(true)
    if (canShow) {
      setSearchParams((current) => {
        const next = new URLSearchParams(current)
        next.set('request', String(request.id))
        return next
      }, { replace: true })
    }
  }

  const closeDetail = (open: boolean) => {
    setDetailOpen(open)
    if (!open) {
      setSearchParams((current) => {
        const next = new URLSearchParams(current)
        next.delete('request')
        return next
      }, { replace: true })
    }
  }

  const openMarkPaid = (request: PaymentRequest) => {
    setSelected(request)
    setPaidOpen(true)
  }

  if (isError) {
    const isForbidden = axios.isAxiosError(error) && error.response?.status === 403
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className={`h-12 w-12 ${isForbidden ? 'text-amber-500' : 'text-red-500'}`} />
        <p className={`font-medium ${isForbidden ? 'text-amber-800' : 'text-red-600'}`}>
          {isForbidden
            ? 'ليس لديك صلاحية لعرض طلبات السداد'
            : 'حدث خطأ في تحميل طلبات السداد'}
        </p>
        {!isForbidden && (
          <p className="text-sm text-slate-500">{getErrorMessage(error, 'تعذر تحميل البيانات')}</p>
        )}
        <button type="button" onClick={() => refetch()} className="btn-primary">
          <RotateCcw className="h-4 w-4" />
          إعادة المحاولة
        </button>
      </div>
    )
  }

  const selectedShipment = selected
    ? shipmentsById.get(paymentRequestShipmentId(selected) ?? 0)
    : undefined

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <Wallet className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">طلبات السداد</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            فواتير رسوم الشركة بانتظار السداد
          </p>
        </div>
      </div>

      <PaymentRequestTable
        requests={rows}
        shipmentsById={shipmentsById}
        isLoading={isLoading}
        onOpen={openDetail}
        onMarkPaid={openMarkPaid}
      />

      <Pagination meta={data?.meta} onPageChange={setPage} />

      <Can permission={PAYMENT_REQUESTS_SHOW_PERMISSION}>
        <PaymentRequestDetailSheet
          request={selected}
          shipment={selectedShipment}
          open={detailOpen}
          onOpenChange={closeDetail}
          canMarkPaid={canUpdate}
          onMarkPaid={openMarkPaid}
        />
      </Can>

      <MarkPaidDialog
        request={selected}
        open={paidOpen}
        onOpenChange={setPaidOpen}
        onPaid={() => closeDetail(false)}
      />
    </div>
  )
}
