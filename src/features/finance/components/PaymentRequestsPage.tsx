import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, Loader2, RotateCcw, Search, Wallet, X } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { PaymentRequestTable } from './PaymentRequestTable'
import { PaymentRequestShipmentDetailSheet } from './PaymentRequestShipmentDetailSheet'
import { usePaymentRequestShipments } from '../hooks/usePaymentRequests'
import { paymentRequestService } from '../api/paymentRequestService'
import type {
  PaymentRequest,
  PaymentRequestListParams,
  PaymentRequestShipmentSummary,
  PaymentRequestStatus,
} from '../types/paymentRequest.type'
import { toast } from 'sonner'
import { t } from '@/i18n/t'

type StatusFilter = '' | PaymentRequestStatus

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'pending', label: 'معلقة' },
  { value: 'paid', label: 'مسددة' },
  { value: 'cancelled', label: 'ملغاة' },
  { value: '', label: 'الكل' },
]

function confirmPaymentPath(requests: PaymentRequest[]): string {
  const ids = requests.map((r) => r.id).join(',')
  return `/finance/payment-requests/confirm?ids=${ids}`
}

export function PaymentRequestsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<StatusFilter>('pending')
  const [transactionNumber, setTransactionNumber] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const debouncedTxn = useDebouncedValue(transactionNumber, 400)
  const [selectedShipment, setSelectedShipment] = useState<PaymentRequestShipmentSummary | null>(
    null
  )
  const [detailOpen, setDetailOpen] = useState(false)
  const [payingShipmentId, setPayingShipmentId] = useState<number | null>(null)

  const listParams = useMemo((): PaymentRequestListParams => {
    const params: PaymentRequestListParams = {
      page,
      per_page: 20,
    }
    if (status === 'pending') {
      params.only_unpaid = 1
    } else if (status) {
      params.status = status
    }
    if (debouncedTxn.trim()) params.transaction_number = debouncedTxn.trim()
    if (clientId != null) params.client_id = clientId
    return params
  }, [status, page, debouncedTxn, clientId])

  const hasSearchFilters = Boolean(debouncedTxn.trim() || clientId)
  const hasFilters = hasSearchFilters || status !== 'pending'

  const resetFilters = () => {
    setStatus('pending')
    setTransactionNumber('')
    setClientId(null)
    setPage(1)
  }

  const { data, isLoading, isError, error, refetch } = usePaymentRequestShipments(listParams)
  const shipments = getPaginatedItems(data)

  const openDetails = (shipment: PaymentRequestShipmentSummary) => {
    setSelectedShipment(shipment)
    setDetailOpen(true)
  }

  const goConfirm = (requests: PaymentRequest[]) => {
    if (requests.length === 0) return
    navigate(confirmPaymentPath(requests))
  }

  const payAllUnpaidForShipment = async (shipment: PaymentRequestShipmentSummary) => {
    setPayingShipmentId(shipment.shipment_id)
    try {
      const result = await paymentRequestService.list(
        {
          shipment_id: shipment.shipment_id,
          status: 'pending',
          per_page: 100,
          page: 1,
        },
        { skipGlobalErrorHandler: true }
      )
      const pending = getPaginatedItems(result)
      if (pending.length === 0) {
        toast.error(t('لا توجد رسوم معلقة لهذه الشحنة'))
        return
      }
      goConfirm(pending)
    } catch (err) {
      toast.error(getErrorMessage(err, t('تعذر تحميل الرسوم المعلقة')))
    } finally {
      setPayingShipmentId(null)
    }
  }

  if (isError) {
    const isForbidden = axios.isAxiosError(error) && error.response?.status === 403
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className={`h-12 w-12 ${isForbidden ? 'text-amber-500' : 'text-red-500'}`} />
        <p className={`font-medium ${isForbidden ? 'text-amber-800' : 'text-red-600'}`}>
          {isForbidden
            ? t('ليس لديك صلاحية لعرض طلبات السداد')
            : t('حدث خطأ في تحميل طلبات السداد')}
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
          <Wallet className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('طلبات السداد')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('قائمة الشحنات ورسومها. افتح التفاصيل للسداد واحداً أو الكل.')}
          </p>
        </div>
      </div>

      {payingShipmentId != null ? (
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t('جاري فتح السداد...')}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('حالة طلب السداد')}>
        {STATUS_TABS.map((tab) => {
          const selectedTab = tab.value === status
          return (
            <button
              key={tab.value || 'all'}
              type="button"
              role="tab"
              aria-selected={selectedTab}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                selectedTab
                  ? 'border-navy-600 bg-navy-50 text-navy-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
              onClick={() => {
                setStatus(tab.value)
                setPage(1)
              }}
            >
              {t(tab.label)}
            </button>
          )
        })}
      </div>

      <div className="card space-y-3 px-4 py-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-500">{t('رقم المعاملة')}</label>
            <div className="relative">
              <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input w-full pe-9"
                dir="ltr"
                placeholder={t('ابحث برقم المعاملة')}
                value={transactionNumber}
                onChange={(e) => {
                  setTransactionNumber(e.target.value)
                  setPage(1)
                }}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">{t('العميل')}</label>
            <ClientSelect
              value={clientId}
              onChange={(id) => {
                setClientId(id)
                setPage(1)
              }}
              emptyLabel={t('كل العملاء')}
            />
          </div>
        </div>
        {hasFilters ? (
          <button type="button" className="btn-secondary btn-sm" onClick={resetFilters}>
            <X className="h-4 w-4" />
            {t('إعادة ضبط الفلاتر')}
          </button>
        ) : null}
      </div>

      {!isLoading && shipments.length > 0 ? (
        <p className="text-sm text-slate-500">
          {shipments.length} {t('شحنة في الصفحة')}
        </p>
      ) : null}

      <PaymentRequestTable
        shipments={shipments}
        isLoading={isLoading}
        emptyMessage={
          hasSearchFilters || status
            ? t('لا توجد شحنات تطابق عوامل التصفية.')
            : t('لا توجد شحنات بطلبات سداد.')
        }
        onOpenDetails={openDetails}
        onPayAllUnpaid={(shipment) => {
          void payAllUnpaidForShipment(shipment)
        }}
      />

      <Pagination meta={data?.meta} onPageChange={setPage} />

      <PaymentRequestShipmentDetailSheet
        shipment={selectedShipment}
        open={detailOpen}
        onOpenChange={(open) => {
          setDetailOpen(open)
          if (!open) setSelectedShipment(null)
        }}
        onPayOne={(request) => goConfirm([request])}
        onPayAll={goConfirm}
      />
    </div>
  )
}
