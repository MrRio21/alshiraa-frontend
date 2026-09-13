import type { ReactNode } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { useTransportOrderCostSummary } from '../../hooks/useTransportOrders'
import { formatTransportMoney } from '../../utils/transportOrder.helpers'
import { t } from '@/i18n/t'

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
      <div className="rounded-xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-slate-800">{t('ملخص تكلفة النقل')}</h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={costFetching}
            onClick={() => void refetchCost()}
          >
            <RefreshCw className={`ms-1 h-3.5 w-3.5 ${costFetching ? 'animate-spin' : ''}`} />
            
            {t('تحديث')}
          </Button>
        </div>
        {costLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
        ) : costError ? (
          <p className="text-sm text-amber-700">{t('تعذر تحميل ملخص التكلفة')}</p>
        ) : (
          <div className="space-y-0 text-sm">
            <Row label={t('سعر العميل')} value={formatTransportMoney(cost?.customer_price, currency)} />
            <Row label={t('تكلفة الناقل')} value={formatTransportMoney(cost?.carrier_cost, currency)} />
            <Row
              label={t('إجمالي المصروفات المعتمدة')}
              value={formatTransportMoney(cost?.approved_expenses_total, currency)}
            />
            <Row
              label={t('إجمالي المصروفات قيد المراجعة')}
              value={formatTransportMoney(cost?.pending_expenses_total, currency)}
              tone="warning"
            />
            <Row
              label={t('إجمالي المصروفات الملغاة')}
              value={formatTransportMoney(cost?.cancelled_expenses_total, currency)}
            />
            <Row
              label={t('الهامش قبل التكاليف الأخرى')}
              value={formatTransportMoney(cost?.margin_before_other_costs, currency)}
              emphasis
            />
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
    <div className="flex min-h-[32px] items-baseline justify-between gap-3 border-b border-slate-100/90 py-1.5 last:border-0">
      <span className={tone === 'warning' ? 'text-amber-800' : 'text-slate-500'}>{label}</span>
      <span
        className={`font-medium ${emphasis ? 'text-navy-800' : ''} ${
          tone === 'warning' ? 'text-amber-800' : 'text-slate-800'
        }`}
      >
        {value}
      </span>
    </div>
  )
}
