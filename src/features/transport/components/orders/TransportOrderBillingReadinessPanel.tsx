import type { ReactNode } from 'react'
import { CheckCircle2, CircleAlert, Loader2 } from 'lucide-react'
import {
  getBillingRequirementDisplay,
  isEmptyReturnRequirement,
} from '../../constants/billingReadiness.constants'
import type { TransportOrderBillingReadiness } from '../../types/transportOrder.type'
import {
  EmptyReturnRequirementContainers,
  EmptyReturnRequirementLink,
  TransportOrderEmptyReturnsOverride,
} from './TransportOrderEmptyReturnsGate'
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

/**
 * The readiness answer as the order shows it: what still holds the invoice,
 * the containers behind the empties requirements, and the manager override.
 */
export function TransportOrderBillingReadinessPanel({
  orderId,
  billing,
  isLoading,
  error,
  workspaceHref,
  onOpenAction,
  handoffAction,
}: {
  orderId: number
  billing: TransportOrderBillingReadiness | null | undefined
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

  const empties = billing.details?.empty_returns ?? null

  if (billing.ready === true) {
    return (
      <div className="overflow-hidden rounded-2xl border border-emerald-200/90 bg-emerald-50/80">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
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
        {empties?.override ? <TransportOrderEmptyReturnsOverride orderId={orderId} empties={empties} /> : null}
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
            const emptiesCode = isEmptyReturnRequirement(code)
            return (
              <li key={code} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm text-slate-800">{display.label}</p>
                  {display.debugCode ? (
                    <p className="font-mono text-[11px] text-slate-400">{display.debugCode}</p>
                  ) : null}
                  {emptiesCode ? <EmptyReturnRequirementContainers code={code} empties={empties} /> : null}
                </div>
                {emptiesCode ? (
                  <EmptyReturnRequirementLink />
                ) : resolvedAction && onOpenAction ? (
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
      <TransportOrderEmptyReturnsOverride orderId={orderId} empties={empties} />
    </section>
  )
}
