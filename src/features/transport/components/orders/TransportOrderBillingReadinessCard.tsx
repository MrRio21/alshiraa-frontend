import type { ReactNode } from 'react'
import { CheckCircle2, CircleAlert, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { getBillingRequirementDisplay } from '../../constants/billingReadiness.constants'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { useTransportOrderBillingReadiness } from '../../hooks/useTransportOrders'
import { t } from '@/i18n/t'

export type TransportOrderBillingAction = 'trips' | 'containers' | 'costs' | 'workspace'

const REQUIREMENT_ACTIONS: Record<string, TransportOrderBillingAction> = {
  customer_price_missing: 'containers',
  open_trips_exist: 'trips',
  no_completed_trip: 'trips',
  containers_incomplete: 'containers',
  pod_missing: 'workspace',
  pod_not_finalized: 'workspace',
  pending_expenses: 'costs',
}

const ACTION_LABELS: Record<TransportOrderBillingAction, string> = {
  trips: 'عرض الرحلات',
  containers: 'عرض الحاويات',
  costs: 'عرض التكاليف',
  workspace: 'تشغيل الحاويات',
}

interface Props {
  orderId: number
  enabled?: boolean
  workspaceHref?: string | null
  onOpenAction?: (action: TransportOrderBillingAction) => void
  handoffAction?: ReactNode
}

export function TransportOrderBillingReadinessCard({
  orderId,
  enabled = true,
  workspaceHref,
  onOpenAction,
  handoffAction,
}: Props) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canView = hasPermission(TRANSPORT_ORDER_PERMISSIONS.billingReadiness)
  const { data: billing, isLoading, error } = useTransportOrderBillingReadiness(
    orderId,
    enabled && canView
  )

  return (
    <Can permission={TRANSPORT_ORDER_PERMISSIONS.billingReadiness}>
      <BillingReadinessPanel
        billing={billing}
        isLoading={isLoading}
        error={error}
        workspaceHref={workspaceHref}
        onOpenAction={onOpenAction}
        handoffAction={handoffAction}
      />
    </Can>
  )
}

function BillingReadinessPanel({
  billing,
  isLoading,
  error,
  workspaceHref,
  onOpenAction,
  handoffAction,
}: {
  billing: ReturnType<typeof useTransportOrderBillingReadiness>['data']
  isLoading: boolean
  error: unknown
  workspaceHref?: string | null
  onOpenAction?: (action: TransportOrderBillingAction) => void
  handoffAction?: ReactNode
}) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-navy-700" />
        {t('جاري التحقق من جاهزية الفوترة…')}
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
        {t('تعذر تحميل جاهزية الفوترة')}
      </div>
    )
  }

  if (!billing) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-sm text-slate-500">
        {t('لا توجد بيانات جاهزية من النظام.')}
      </div>
    )
  }

  if (billing.ready === true) {
    return (
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/80 px-4 py-3">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <div>
            <p className="text-sm font-semibold text-emerald-950">{t('جاهز للفوترة')}</p>
            <p className="mt-0.5 text-xs text-emerald-800">
              {t('الأمر جاهز للفوترة بواسطة الحسابات')}
            </p>
          </div>
        </div>
        {handoffAction}
      </div>
    )
  }

  const missing = billing.missing_requirements ?? []

  return (
    <section className="overflow-hidden rounded-2xl border border-amber-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <div className="flex items-start gap-3 border-b border-amber-100 bg-amber-50/80 px-4 py-3">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div>
          <p className="text-sm font-semibold text-amber-950">{t('غير جاهز للفوترة')}</p>
          <p className="mt-0.5 text-xs text-amber-800">
            {missing.length > 0
              ? t('أكمل المتطلبات التالية قبل إرسال الأمر للحسابات')
              : t('النظام لم يحدد متطلبات إضافية')}
          </p>
        </div>
      </div>
      {missing.length > 0 ? (
        <ul className="divide-y divide-slate-100">
          {missing.map((code) => {
            const display = getBillingRequirementDisplay(code)
            const action = REQUIREMENT_ACTIONS[code]
            const resolvedAction =
              action === 'workspace' && !workspaceHref ? 'containers' : action
            return (
              <li key={code} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm text-slate-800">{display.label}</p>
                  {display.debugCode ? (
                    <p className="font-mono text-[11px] text-slate-400">{display.debugCode}</p>
                  ) : null}
                </div>
                {resolvedAction && onOpenAction ? (
                  <button
                    type="button"
                    className="text-xs font-medium text-navy-700 hover:underline"
                    onClick={() => onOpenAction(resolvedAction)}
                  >
                    {t(ACTION_LABELS[resolvedAction])}
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}
    </section>
  )
}
