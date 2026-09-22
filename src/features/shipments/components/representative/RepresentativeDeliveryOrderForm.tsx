import { useEffect, useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { AgentSelect } from '@/features/agents/components/AgentSelect'
import { Can } from '@/components/shared/Can'
import { getValidationErrors } from '@/lib/axios'
import { useFollowUpDeliveryOrder } from '../../hooks/useFollowUp'
import {
  followUpMutationError,
  useFollowUpUpdateDeliveryOrder,
} from '../../hooks/useFollowUpMutations'
import type { FollowUpDeliveryOrderStatusCode } from '../../types/followUp.type'
import type { Shipment } from '../../types/shipment.type'
import { isHttpStatus } from '../../utils/shipmentDetailPresentation'
import {
  buildFollowUpDeliveryOrderPayload,
  fieldError,
  isFollowUpDoLinked,
  normalizeFollowUpDoStatus,
  resolveFollowUpDeliveryOrderSource,
  toDateInputValue,
  toDateTimeLocalValue,
} from '../../utils/followUpWorkspace'
import {
  canLinkDeliveryOrder,
  FOLLOW_UP_DO_STATUS_LABELS,
  type RepresentativeStepState,
} from '../../utils/representativeQueue'
import { RepresentativeStepHeader } from './RepresentativeStepHeader'
import { t } from '@/i18n/t'

interface RepresentativeDeliveryOrderFormProps {
  shipment: Shipment
  canWrite: boolean
  stepState: RepresentativeStepState
  hasInvoice?: boolean
}

export function RepresentativeDeliveryOrderForm({
  shipment,
  canWrite,
  stepState,
  hasInvoice = false,
}: RepresentativeDeliveryOrderFormProps) {
  const {
    data: dedicatedDo,
    isLoading,
    isError,
    error,
    refetch,
  } = useFollowUpDeliveryOrder(shipment.id)
  const { mutate: save, isPending } = useFollowUpUpdateDeliveryOrder(shipment.id)

  const doSource = resolveFollowUpDeliveryOrderSource({
    dedicatedRecord: dedicatedDo,
    nested: {
      status: shipment.delivery_order_status ?? null,
      delivery_order_number: shipment.delivery_order_number ?? null,
      agent_id: shipment.delivery_order_agent_id ?? null,
      issued_at: shipment.delivery_order_issued_at ?? null,
      expires_at: shipment.delivery_order_expires_at ?? null,
      linked_at: shipment.delivery_order_linked_at ?? null,
      linked_by: shipment.delivery_order_linked_by ?? null,
      notes: shipment.delivery_order_notes ?? null,
      container_return_email: shipment.container_return_email ?? null,
      container_return_date: shipment.container_return_date ?? null,
    },
  })

  const alreadyLinked = isFollowUpDoLinked(doSource.status)
  const canLink = canLinkDeliveryOrder({
    hasInvoice,
    alreadyLinked,
  })
  const [doStatus, setDoStatus] = useState<FollowUpDeliveryOrderStatusCode>('not_linked')
  const [doNumber, setDoNumber] = useState('')
  const [doIssuedAt, setDoIssuedAt] = useState('')
  const [doExpiry, setDoExpiry] = useState('')
  const [agentId, setAgentId] = useState<number | null>(null)
  const [doNotes, setDoNotes] = useState('')
  const [returnDeadline, setReturnDeadline] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null)

  /* Existing DO form hydrates controlled fields from the loaded record. */
  /* eslint-disable react-hooks/set-state-in-effect -- hydrate from follow-up DO source */
  useEffect(() => {
    setDoStatus(normalizeFollowUpDoStatus(doSource.status))
    setDoNumber(doSource.delivery_order_number ?? '')
    setDoIssuedAt(toDateTimeLocalValue(doSource.issued_at))
    setDoExpiry(toDateInputValue(doSource.expires_at))
    setAgentId(doSource.agent_id)
    setDoNotes(doSource.notes ?? '')
    setReturnDeadline(toDateInputValue(doSource.container_return_date))
  }, [
    doSource.agent_id,
    doSource.delivery_order_number,
    doSource.expires_at,
    doSource.issued_at,
    doSource.notes,
    doSource.status,
    doSource.container_return_date,
  ])
  /* eslint-enable react-hooks/set-state-in-effect */

  const submit = () => {
    setFormError(null)
    setFieldErrors(null)
    if (doStatus === 'linked' && !canLink) {
      setFormError(t('أرفق فاتورة إذن التسليم أولاً قبل ربط الإذن.'))
      return
    }

    save(
      buildFollowUpDeliveryOrderPayload({
        status: doStatus,
        deliveryOrderNumber: doNumber,
        agentId,
        issuedAt: doIssuedAt,
        expiresAt: doExpiry,
        notes: doNotes,
        containerReturnDate: returnDeadline,
      }),
      {
        onSuccess: () => {
          void refetch()
        },
        onError: (err) => {
          if (isHttpStatus(err, 403)) {
            setFormError(t('ليست لديك صلاحية لتحديث إذن التسليم'))
            return
          }
          setFieldErrors(getValidationErrors(err))
          setFormError(followUpMutationError(err, t('فشل تحديث إذن التسليم')))
        },
      }
    )
  }

  if (isError && isHttpStatus(error, 403)) {
    return (
      <section className="card space-y-2 p-4">
        <h2 className="text-sm font-semibold text-slate-800">{t('إذن التسليم')}</h2>
        <p className="text-sm text-amber-800">{t('ليست لديك صلاحية لعرض إذن التسليم')}</p>
      </section>
    )
  }

  const loadWarning = isError
    ? t('تعذر تحميل سجل إذن التسليم المخصص — تُعرض آخر بيانات الشحنة من النظام.')
    : null

  return (
    <section id="do-link" className="card space-y-2 p-3">
      <RepresentativeStepHeader
        step={2}
        title={t('ربط إذن التسليم')}
        state={stepState}
        description={t('بعد إرفاق الفاتورة حدّث حالة الإذن ورقمَه ثم احفظ.')}
      />

      {loadWarning && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <span>{loadWarning}</span>
          <Button type="button" variant="outline" className="btn-sm" onClick={() => refetch()}>
            
            {t('إعادة المحاولة')}
          </Button>
        </div>
      )}

      {!hasInvoice && !alreadyLinked && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950">
          
          {t('أرفق فاتورة إذن التسليم من الخطوة 1 قبل ربط إذن التسليم. يمكنك إدخال رقم الإذن الآن.')}
        </p>
      )}

      {isLoading && dedicatedDo == null && shipment.delivery_order_status == null ? (
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="min-w-0">
              <Label>{t('حالة إذن التسليم')}</Label>
              <select
                className="input mt-1 w-full min-w-0 py-2"
                value={doStatus}
                disabled={!canWrite}
                onChange={(e) => {
                  const next = e.target.value as FollowUpDeliveryOrderStatusCode
                  if (next === 'linked' && !canLink) {
                    setFormError(t('أرفق فاتورة إذن التسليم أولاً قبل ربط الإذن.'))
                    return
                  }
                  setFormError(null)
                  setDoStatus(next)
                }}
              >
                <option value="not_linked">{t(FOLLOW_UP_DO_STATUS_LABELS.not_linked)}</option>
                <option value="linked" disabled={!canLink}>
                  {t(FOLLOW_UP_DO_STATUS_LABELS.linked)}
                </option>
              </select>
              {fieldError(fieldErrors, 'status') && (
                <p className="mt-1 text-xs text-red-600">{fieldError(fieldErrors, 'status')}</p>
              )}
            </div>
            <div className="min-w-0">
              <Label>{t('رقم إذن التسليم')}</Label>
              <input
                className="input mt-1 w-full min-w-0 py-2"
                value={doNumber}
                disabled={!canWrite}
                onChange={(e) => setDoNumber(e.target.value)}
                placeholder={t('اختياري')}
              />
              {fieldError(fieldErrors, 'delivery_order_number') && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldError(fieldErrors, 'delivery_order_number')}
                </p>
              )}
            </div>
          </div>

          <details className="rounded-md border border-slate-200 bg-slate-50/60 p-3">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">{t('تفاصيل إضافية')}</summary>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="min-w-0">
                <Label>{t('الوكيل')}</Label>
                <Can
                  permission="agents.index"
                  fallback={
                    <p className="mt-1 text-sm text-slate-600">{agentId != null ? `#${agentId}` : '—'}</p>
                  }
                >
                  <AgentSelect
                    value={agentId}
                    onChange={setAgentId}
                    allowEmpty
                    disabled={!canWrite}
                  />
                </Can>
              </div>
              <div className="min-w-0">
                <Label>{t('تاريخ الإصدار')}</Label>
                <input
                  type="datetime-local"
                  dir="ltr"
                  className="input mt-1 w-full min-w-0 max-w-full py-2"
                  value={doIssuedAt}
                  disabled={!canWrite}
                  onChange={(e) => setDoIssuedAt(e.target.value)}
                />
              </div>
              <div className="min-w-0">
                <Label>{t('تاريخ الانتهاء')}</Label>
                <input
                  type="date"
                  className="input mt-1 w-full min-w-0 max-w-full py-2"
                  value={doExpiry}
                  disabled={!canWrite}
                  onChange={(e) => setDoExpiry(e.target.value)}
                />
              </div>
              <div className="min-w-0">
                <Label htmlFor="container-return-deadline">{t('آخر موعد لرجوع الحاويات')}</Label>
                <input
                  id="container-return-deadline"
                  type="date"
                  className="input mt-1 w-full min-w-0 max-w-full py-2"
                  value={returnDeadline}
                  disabled={!canWrite}
                  onChange={(e) => setReturnDeadline(e.target.value)}
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {t('الموعد الابتدائي لرجوع الحاويات من إذن التسليم أو ورقة الرجوع. اختياري للشحنات القديمة.')}
                </p>
                {fieldError(fieldErrors, 'container_return_date') && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldError(fieldErrors, 'container_return_date')}
                  </p>
                )}
              </div>
              <div className="md:col-span-2">
                <Label>{t('ملاحظات')}</Label>
                <textarea
                  className="input mt-1 min-h-[44px] w-full py-2"
                  value={doNotes}
                  disabled={!canWrite}
                  onChange={(e) => setDoNotes(e.target.value)}
                />
              </div>
            </div>
          </details>

          {formError && <p className="text-sm text-red-600">{formError}</p>}
          {!canWrite && (
            <p className="text-sm text-slate-500">{t('عرض فقط — التعديل متاح لقسم المندوب والصلاحيات العليا.')}</p>
          )}
          {canWrite && (
            <Button type="button" className="btn-primary w-full sm:w-auto" disabled={isPending} onClick={submit}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              
              {t('حفظ إذن التسليم')}
            </Button>
          )}
        </>
      )}
    </section>
  )
}
