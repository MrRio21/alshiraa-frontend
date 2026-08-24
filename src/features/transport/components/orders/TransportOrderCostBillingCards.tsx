import { Loader2, RefreshCw } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  useTransportOrderBillingReadiness,
  useTransportOrderCostSummary,
} from '../../hooks/useTransportOrders'
import { formatTransportMoney } from '../../utils/transportOrder.helpers'

interface Props {
  orderId: number
  enabled?: boolean
  currencyCode?: string | null
}

export function TransportOrderCostBillingCards({
  orderId,
  enabled = true,
  currencyCode,
}: Props) {
  const {
    data: cost,
    isLoading: costLoading,
    error: costError,
    refetch: refetchCost,
    isFetching: costFetching,
  } = useTransportOrderCostSummary(orderId, enabled)
  const {
    data: billing,
    isLoading: billingLoading,
    error: billingError,
    refetch: refetchBilling,
    isFetching: billingFetching,
  } = useTransportOrderBillingReadiness(orderId, enabled)

  const detailEntries = billing?.details
    ? Object.entries(billing.details).filter(([, value]) => value !== undefined)
    : []

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Can permission="transport-orders.cost-summary">
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-800">ملخص التكلفة</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={costFetching}
              onClick={() => void refetchCost()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ml-1 ${costFetching ? 'animate-spin' : ''}`} />
              تحديث
            </Button>
          </div>
          {costLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
          ) : costError ? (
            <p className="text-sm text-amber-700">تعذر تحميل ملخص التكلفة</p>
          ) : (
            <div className="space-y-2 text-sm">
              <Row
                label="سعر العميل"
                value={formatTransportMoney(cost?.customer_price, cost?.currency_code ?? currencyCode)}
              />
              <Row
                label="الحد الأدنى للعقد"
                value={formatTransportMoney(
                  cost?.contract_minimum_price,
                  cost?.currency_code ?? currencyCode
                )}
              />
              <Row
                label="المصروفات المعتمدة"
                value={formatTransportMoney(
                  cost?.approved_expenses_total,
                  cost?.currency_code ?? currencyCode
                )}
              />
              <Row
                label="الهامش قبل التكاليف الأخرى"
                value={formatTransportMoney(
                  cost?.margin_before_other_costs,
                  cost?.currency_code ?? currencyCode
                )}
              />
              <Row label="العملة" value={cost?.currency_code ?? currencyCode ?? '—'} />
              <Row label="عدد المصروفات" value={cost?.expense_count ?? 0} />
            </div>
          )}
        </div>
      </Can>

      <Can permission="transport-orders.billing-readiness">
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-800">جاهزية الفوترة</h3>
            <div className="flex items-center gap-2">
              {billing && (
                <StatusBadge
                  variant={billing.ready ? 'success' : 'warning'}
                  label={billing.ready ? 'جاهز' : 'غير جاهز'}
                />
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={billingFetching}
                onClick={() => void refetchBilling()}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ml-1 ${billingFetching ? 'animate-spin' : ''}`}
                />
                تحديث
              </Button>
            </div>
          </div>
          {billingLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
          ) : billingError ? (
            <p className="text-sm text-amber-700">تعذر تحميل جاهزية الفوترة</p>
          ) : (
            <div className="space-y-3 text-sm">
              {detailEntries.length > 0 && (
                <ul className="space-y-1.5">
                  {detailEntries.map(([key, value]) => {
                    const ok = value === true || value === 'ok' || value === 'passed'
                    const failed = value === false || value === 'missing' || value === 'failed'
                    const mark = ok ? '✓' : failed ? '✗' : '•'
                    return (
                      <li
                        key={key}
                        className={
                          ok ? 'text-emerald-700' : failed ? 'text-rose-700' : 'text-slate-700'
                        }
                      >
                        {mark} {formatDetailKey(key)}
                        {!ok && !failed && value != null ? `: ${String(value)}` : ''}
                      </li>
                    )
                  })}
                </ul>
              )}
              {billing?.missing_requirements?.length ? (
                <div>
                  <p className="text-slate-500 mb-1">المتطلبات الناقصة:</p>
                  <ul className="list-disc pr-5 text-rose-700 space-y-1">
                    {billing.missing_requirements.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                !detailEntries.length && (
                  <p className="text-slate-600">لا توجد متطلبات ناقصة</p>
                )
              )}
              <p className="text-xs text-slate-400">
                تقييم Backend فقط — لا يتم إنشاء فاتورة من هذه الشاشة.
              </p>
            </div>
          )}
        </div>
      </Can>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}

function formatDetailKey(key: string): string {
  return key.replace(/_/g, ' ')
}
