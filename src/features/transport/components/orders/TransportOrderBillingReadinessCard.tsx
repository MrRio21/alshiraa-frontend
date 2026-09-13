import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { getBillingRequirementDisplay } from '../../constants/billingReadiness.constants'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { useTransportOrderBillingReadiness } from '../../hooks/useTransportOrders'
import { t } from '@/i18n/t'

interface Props {
  orderId: number
  enabled?: boolean
}

export function TransportOrderBillingReadinessCard({ orderId, enabled = true }: Props) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canView = hasPermission(TRANSPORT_ORDER_PERMISSIONS.billingReadiness)
  const { data: billing, isLoading, error } = useTransportOrderBillingReadiness(
    orderId,
    enabled && canView
  )

  return (
    <Can permission={TRANSPORT_ORDER_PERMISSIONS.billingReadiness}>
      <BillingReadinessStrip billing={billing} isLoading={isLoading} error={error} />
    </Can>
  )
}

function BillingReadinessStrip({
  billing,
  isLoading,
  error,
}: {
  billing: ReturnType<typeof useTransportOrderBillingReadiness>['data']
  isLoading: boolean
  error: unknown
}) {
  const ready = billing?.ready === true
  const missing = billing?.missing_requirements ?? []

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200/70 bg-white px-4 py-2.5 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-navy-700" />
        
        {t('جاري التحقق من جاهزية الفوترة…')}
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 px-4 py-2.5 text-sm text-amber-900">
        
        {t('تعذر تحميل جاهزية الفوترة')}
      </div>
    )
  }

  if (!billing) {
    return (
      <div className="rounded-xl border border-slate-200/70 bg-white px-4 py-2.5 text-sm text-slate-500">
        
        {t('لا توجد بيانات جاهزية من النظام.')}
      </div>
    )
  }

  if (ready) {
    return (
      <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/90 px-4 py-2.5 text-sm font-medium text-emerald-900">
        
        {t('الأمر جاهز للفوترة بواسطة الحسابات')}
      </div>
    )
  }

  const reasons = missing
    .map((code) => getBillingRequirementDisplay(code).label)
    .filter(Boolean)
  const message =
    reasons.length > 0
      ? `غير جاهز للفوترة — ${reasons.slice(0, 3).join(' · ')}${reasons.length > 3 ? '…' : ''}`
      : t('غير جاهز للفوترة')

  return (
    <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-2.5 text-sm text-amber-950">
      {message}
    </div>
  )
}
