import type { ReactNode } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { useTransportOrderCostSummary } from '../../hooks/useTransportOrders'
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
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canViewCost = hasPermission(TRANSPORT_ORDER_PERMISSIONS.costSummary)
  const {
    data: cost,
    isLoading: costLoading,
    error: costError,
    refetch: refetchCost,
    isFetching: costFetching,
  } = useTransportOrderCostSummary(orderId, enabled && canViewCost)

  const currency = cost?.currency_code ?? currencyCode

  return (
    <Can permission={TRANSPORT_ORDER_PERMISSIONS.costSummary}>
      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-800">ملخص تكلفة النقل</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              التكلفة التشغيلية مستقلة عن جاهزية الفوترة.
            </p>
          </div>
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
            <Row label="سعر العميل" value={formatTransportMoney(cost?.customer_price, currency)} />
            <Row label="تكلفة الناقل" value={formatTransportMoney(cost?.carrier_cost, currency)} />
            <Row
              label="إجمالي المصروفات المعتمدة"
              value={formatTransportMoney(cost?.approved_expenses_total, currency)}
            />
            <Row
              label="إجمالي المصروفات قيد المراجعة"
              value={formatTransportMoney(cost?.pending_expenses_total, currency)}
              tone="warning"
            />
            <Row
              label="إجمالي المصروفات الملغاة"
              value={formatTransportMoney(cost?.cancelled_expenses_total, currency)}
            />
            <Row
              label="الهامش قبل التكاليف الأخرى"
              value={formatTransportMoney(cost?.margin_before_other_costs, currency)}
              emphasis
            />
            <p className="text-xs text-slate-500 pt-1">
              الهامش الموجب لا يعني أن الأمر جاهز للفوترة، واعتماد المصروفات لا يعني صدور فاتورة.
              القيم كما يعيدها النظام.
            </p>
          </div>
        )}
      </div>
    </Can>
  )
}

function Row({
  label,
  value,
  tone,
  emphasis,
}: {
  label: string
  value: ReactNode
  tone?: 'warning'
  emphasis?: boolean
}) {
  return (
    <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
      <span className={tone === 'warning' ? 'text-amber-800' : 'text-slate-500'}>{label}</span>
      <span className={`font-medium ${emphasis ? 'text-navy-800' : ''} ${tone === 'warning' ? 'text-amber-800' : ''}`}>
        {value}
      </span>
    </div>
  )
}
