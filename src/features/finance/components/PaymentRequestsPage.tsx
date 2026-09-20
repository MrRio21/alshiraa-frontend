import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, RotateCcw, Search, Wallet, X } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { Can } from '@/components/shared/Can'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { PaymentRequestTable } from './PaymentRequestTable'
import { PaymentRequestDetailSheet } from './PaymentRequestDetailSheet'
import {
  PAYMENT_REQUESTS_SHOW_PERMISSION,
  PAYMENT_REQUESTS_UPDATE_PERMISSION,
  usePaymentRequest,
  usePaymentRequests,
} from '../hooks/usePaymentRequests'
import { groupPaymentRequestsByShipment } from '../utils/paymentRequestDisplay'
import type {
  PaymentRequest,
  PaymentRequestListParams,
  PaymentRequestStatus,
} from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

/** Matches IndexPaymentRequestsRequest. */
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

  const [searchParams, setSearchParams] = useSearchParams()
  const requestedId = Number(searchParams.get('request') ?? '')
  const [selected, setSelected] = useState<PaymentRequest | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const canUpdate = useAuthStore((state) => state.hasPermission(PAYMENT_REQUESTS_UPDATE_PERMISSION))
  const canShow = useAuthStore((state) => state.hasPermission(PAYMENT_REQUESTS_SHOW_PERMISSION))

  const listParams = useMemo((): PaymentRequestListParams => {
    const params: PaymentRequestListParams = {
      page,
      per_page: 50,
    }
    if (status) params.status = status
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

  const { data, isLoading, isError, error, refetch } = usePaymentRequests(listParams)
  const rows = getPaginatedItems(data)
  const shipmentCount = groupPaymentRequestsByShipment(rows).length
  const pendingOnPage = rows.filter((request) => request.status === 'pending').length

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
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.set('request', String(request.id))
          return next
        },
        { replace: true }
      )
    }
  }

  const closeDetail = (open: boolean) => {
    setDetailOpen(open)
    if (!open) {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.delete('request')
          return next
        },
        { replace: true }
      )
    }
  }

  const goConfirm = (requests: PaymentRequest[]) => {
    if (requests.length === 0) return
    navigate(confirmPaymentPath(requests))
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
            {t('كل شحنة في بطاقة واحدة. سدد طلباً واحداً أو كل الطلبات المعلقة معاً.')}
          </p>
        </div>
      </div>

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

      {!isLoading && rows.length > 0 ? (
        <p className="text-sm text-slate-500">
          {shipmentCount} {t('شحنة')} · {rows.length} {t('طلب')}
          {pendingOnPage > 0 ? ` · ${pendingOnPage} ${t('معلق')}` : ''}
        </p>
      ) : null}

      <PaymentRequestTable
        requests={rows}
        isLoading={isLoading}
        emptyMessage={
          hasSearchFilters || status
            ? t('لا توجد طلبات تطابق عوامل التصفية.')
            : t('لا توجد طلبات سداد.')
        }
        onOpen={openDetail}
        onMarkPaid={(request) => goConfirm([request])}
        onMarkPaidAll={goConfirm}
      />

      <Pagination meta={data?.meta} onPageChange={setPage} />

      <Can permission={PAYMENT_REQUESTS_SHOW_PERMISSION}>
        <PaymentRequestDetailSheet
          request={selected}
          open={detailOpen}
          onOpenChange={closeDetail}
          canMarkPaid={canUpdate}
          onMarkPaid={(request) => {
            closeDetail(false)
            goConfirm([request])
          }}
        />
      </Can>
    </div>
  )
}
