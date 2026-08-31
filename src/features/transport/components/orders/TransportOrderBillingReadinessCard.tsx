import { Loader2, RefreshCw } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useAuthStore } from '@/store/authStore'
import { getBillingRequirementDisplay } from '../../constants/billingReadiness.constants'
import {
  getTransportOrderStatusLabel,
  TRANSPORT_ORDER_PERMISSIONS,
} from '../../constants/transportOrder.constants'
import { useTransportOrderBillingReadiness } from '../../hooks/useTransportOrders'
import {
  billingPodRefsUseContainers,
  formatTripPodRefs,
  parseBillingReadinessDetails,
} from '../../utils/billingReadiness.helpers'
import { formatTransportMoney } from '../../utils/transportOrder.helpers'

interface Props {
  orderId: number
  enabled?: boolean
  currencyCode?: string | null
}

export function TransportOrderBillingReadinessCard({
  orderId,
  enabled = true,
  currencyCode,
}: Props) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canView = hasPermission(TRANSPORT_ORDER_PERMISSIONS.billingReadiness)
  const {
    data: billing,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useTransportOrderBillingReadiness(orderId, enabled && canView)

  return (
    <Can permission={TRANSPORT_ORDER_PERMISSIONS.billingReadiness}>
      <BillingReadinessBody
        billing={billing}
        isLoading={isLoading}
        error={error}
        refetch={refetch}
        isFetching={isFetching}
        currencyCode={currencyCode}
      />
    </Can>
  )
}

function BillingReadinessBody({
  billing,
  isLoading,
  error,
  refetch,
  isFetching,
  currencyCode,
}: {
  billing: ReturnType<typeof useTransportOrderBillingReadiness>['data']
  isLoading: boolean
  error: unknown
  refetch: () => void
  isFetching: boolean
  currencyCode?: string | null
}) {
  const ready = billing?.ready === true
  const missing = billing?.missing_requirements ?? []
  const details = parseBillingReadinessDetails(billing?.details ?? null)
  const currency = details.currencyCode ?? currencyCode
  const showCustomerPrice =
    details.customerPrice != null || missing.includes('customer_price_missing')
  const showTripCounts =
    details.completedTripCount != null ||
    details.openTripCount != null ||
    details.tripCount != null
  const showPendingExpenses =
    missing.includes('pending_expenses') ||
    (details.pendingExpenseCount != null && details.pendingExpenseCount > 0)
  const showContainerProgress = details.containerProgress != null
  const missingPodTrips = missing.includes('pod_missing')
    ? formatTripPodRefs(details.tripsMissingPod)
    : ''
  const draftPodTrips = missing.includes('pod_not_finalized')
    ? formatTripPodRefs(details.tripsWithDraftPod)
    : ''
  const missingPodUsesContainers =
    missing.includes('pod_missing') && billingPodRefsUseContainers(details.tripsMissingPod)
  const draftPodUsesContainers =
    missing.includes('pod_not_finalized') &&
    billingPodRefsUseContainers(details.tripsWithDraftPod)

  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="font-semibold text-slate-800">جاهزية الفوترة</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            التقييم من النظام فقط. ملخص التكلفة لا يحدد جاهزية الفاتورة.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {billing && (
            <StatusBadge
              variant={ready ? 'success' : 'warning'}
              label={ready ? 'جاهز للفوترة' : 'غير جاهز للفوترة'}
            />
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            <RefreshCw className={`h-3.5 w-3.5 ml-1 ${isFetching ? 'animate-spin' : ''}`} />
            تحديث
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
      ) : error ? (
        <p className="text-sm text-amber-700">تعذر تحميل جاهزية الفوترة</p>
      ) : !billing ? (
        <p className="text-sm text-slate-500">لا توجد بيانات جاهزية من النظام.</p>
      ) : (
        <div className="space-y-3">
          <div
            className={`rounded-md px-3 py-2 text-sm font-medium ${
              ready
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border border-amber-200 bg-amber-50 text-amber-950'
            }`}
          >
            {ready
              ? 'جاهز لإصدار الفاتورة بواسطة الحسابات'
              : 'غير جاهز للفوترة — راجع المتطلبات الناقصة أدناه'}
          </div>

          {ready && (
            <p className="text-xs text-slate-500">
              إصدار الفاتورة من مسؤولية الحسابات، وليست ضمن إجراءات النقل.
            </p>
          )}

          {!ready && missing.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-1.5">ما الذي يمنع الفوترة؟</p>
              <ul className="space-y-1 text-sm text-rose-800">
                {missing.map((code) => {
                  const display = getBillingRequirementDisplay(code)
                  return (
                    <li key={code}>
                      {display.label}
                      {display.debugCode ? (
                        <span className="mr-2 font-mono text-[11px] text-slate-400" dir="ltr">
                          {display.debugCode}
                        </span>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
              {missingPodTrips ? (
                <p className="mt-1 text-xs text-slate-500">
                  {missingPodUsesContainers
                    ? 'حاويات بدون إثبات تسليم مكتمل'
                    : 'رحلات بلا إثبات تسليم'}
                  : {missingPodTrips}
                </p>
              ) : null}
              {draftPodTrips ? (
                <p className="mt-1 text-xs text-slate-500">
                  {draftPodUsesContainers
                    ? 'حاويات بإثبات تسليم غير معتمد'
                    : 'رحلات بإثبات تسليم غير معتمد'}
                  : {draftPodTrips}
                </p>
              ) : null}
            </div>
          )}

          {!ready && missing.length === 0 && (
            <p className="text-sm text-slate-600">النظام لم يُرجع متطلبات ناقصة.</p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {details.orderStatus && (
              <Metric
                label="حالة الأمر"
                value={getTransportOrderStatusLabel(details.orderStatus)}
              />
            )}
            {showCustomerPrice && (
              <Metric
                label="سعر العميل"
                value={formatTransportMoney(details.customerPrice, currency)}
              />
            )}
            {showTripCounts && (
              <Metric
                label="الرحلات"
                value={`مكتملة ${details.completedTripCount ?? '—'} / مفتوحة ${details.openTripCount ?? '—'}`}
              />
            )}
            {showPendingExpenses && (
              <Metric
                label="مصروفات قيد المراجعة"
                value={String(details.pendingExpenseCount ?? '—')}
                warning
              />
            )}
            {showContainerProgress && details.containerProgress && (
              <Metric
                label="الحاويات"
                value={`${details.containerProgress.completed_containers} من ${details.containerProgress.total_containers} مكتملة`}
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Metric({
  label,
  value,
  warning,
}: {
  label: string
  value: string
  warning?: boolean
}) {
  return (
    <div className={`rounded-md border px-2.5 py-2 ${warning ? 'border-amber-200 bg-amber-50' : 'border-slate-100 bg-slate-50'}`}>
      <p className="text-slate-500">{label}</p>
      <p className={`mt-0.5 font-medium ${warning ? 'text-amber-900' : 'text-slate-800'}`}>{value}</p>
    </div>
  )
}
