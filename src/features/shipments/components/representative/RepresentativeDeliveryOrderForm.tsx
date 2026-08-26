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
  containerReturnEmailError,
  FOLLOW_UP_DO_STATUS_LABELS,
  isAwaitingEir,
} from '../../utils/representativeQueue'

interface RepresentativeDeliveryOrderFormProps {
  shipment: Shipment
  canWrite: boolean
}

export function RepresentativeDeliveryOrderForm({
  shipment,
  canWrite,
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
    },
  })

  const [doStatus, setDoStatus] = useState<FollowUpDeliveryOrderStatusCode>('not_linked')
  const [doNumber, setDoNumber] = useState('')
  const [containerReturnEmail, setContainerReturnEmail] = useState('')
  const [doIssuedAt, setDoIssuedAt] = useState('')
  const [doExpiry, setDoExpiry] = useState('')
  const [agentId, setAgentId] = useState<number | null>(null)
  const [doNotes, setDoNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null)

  useEffect(() => {
    setDoStatus(normalizeFollowUpDoStatus(doSource.status))
    setDoNumber(doSource.delivery_order_number ?? '')
    setContainerReturnEmail(doSource.container_return_email ?? '')
    setDoIssuedAt(toDateTimeLocalValue(doSource.issued_at))
    setDoExpiry(toDateInputValue(doSource.expires_at))
    setAgentId(doSource.agent_id)
    setDoNotes(doSource.notes ?? '')
  }, [
    doSource.agent_id,
    doSource.container_return_email,
    doSource.delivery_order_number,
    doSource.expires_at,
    doSource.issued_at,
    doSource.notes,
    doSource.status,
  ])

  const awaitingEir = isAwaitingEir({
    status: doStatus,
    email: containerReturnEmail,
  })
  const linked = isFollowUpDoLinked(doStatus)

  const submit = () => {
    setFormError(null)
    setFieldErrors(null)
    const nextEmailError = containerReturnEmailError(containerReturnEmail)
    setEmailError(nextEmailError)
    if (nextEmailError) return

    save(
      buildFollowUpDeliveryOrderPayload({
        status: doStatus,
        deliveryOrderNumber: doNumber,
        agentId,
        issuedAt: doIssuedAt,
        expiresAt: doExpiry,
        notes: doNotes,
        containerReturnEmail,
      }),
      {
        onSuccess: () => {
          void refetch()
        },
        onError: (err) => {
          if (isHttpStatus(err, 403)) {
            setFormError('ليست لديك صلاحية لتحديث إذن التسليم')
            return
          }
          setFieldErrors(getValidationErrors(err))
          const emailField = fieldError(getValidationErrors(err), 'container_return_email')
          if (emailField) setEmailError('أدخل إيميل صحيحًا لإيميل رجوع الحاوية')
          setFormError(followUpMutationError(err, 'فشل تحديث إذن التسليم'))
        },
      }
    )
  }

  if (isError && isHttpStatus(error, 403)) {
    return (
      <section className="card space-y-2 p-4">
        <h2 className="text-sm font-semibold text-slate-800">إذن التسليم</h2>
        <p className="text-sm text-amber-800">ليست لديك صلاحية لعرض إذن التسليم</p>
      </section>
    )
  }

  const loadWarning = isError
    ? 'تعذر تحميل سجل إذن التسليم المخصص — تُعرض آخر بيانات الشحنة من النظام.'
    : null

  return (
    <section className="card space-y-4 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold text-slate-800">إذن التسليم</h2>
        {awaitingEir ? (
          <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
            بانتظار EIR
          </span>
        ) : (
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
              linked ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {FOLLOW_UP_DO_STATUS_LABELS[doStatus]}
          </span>
        )}
      </div>

      {loadWarning && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <span>{loadWarning}</span>
          <Button type="button" variant="outline" className="btn-sm" onClick={() => refetch()}>
            إعادة المحاولة
          </Button>
        </div>
      )}

      {awaitingEir && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          إذن التسليم مربوط، أضف إيميل رجوع الحاوية لإكمال المهمة.
        </p>
      )}

      {isLoading && dedicatedDo == null && shipment.delivery_order_status == null ? (
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <Label>حالة إذن التسليم</Label>
              <select
                className="input mt-1 w-full py-2"
                value={doStatus}
                disabled={!canWrite}
                onChange={(e) => setDoStatus(e.target.value as FollowUpDeliveryOrderStatusCode)}
              >
                <option value="not_linked">{FOLLOW_UP_DO_STATUS_LABELS.not_linked}</option>
                <option value="linked">{FOLLOW_UP_DO_STATUS_LABELS.linked}</option>
              </select>
              {fieldError(fieldErrors, 'status') && (
                <p className="mt-1 text-xs text-red-600">{fieldError(fieldErrors, 'status')}</p>
              )}
            </div>
            <div>
              <Label>رقم إذن التسليم</Label>
              <input
                className="input mt-1 w-full py-2"
                value={doNumber}
                disabled={!canWrite}
                onChange={(e) => setDoNumber(e.target.value)}
                placeholder="اختياري"
              />
              {fieldError(fieldErrors, 'delivery_order_number') && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldError(fieldErrors, 'delivery_order_number')}
                </p>
              )}
            </div>
            <div className="md:col-span-2">
              <Label>إيميل رجوع الحاوية (EIR)</Label>
              <input
                type="email"
                dir="ltr"
                className="input mt-1 w-full py-2"
                value={containerReturnEmail}
                disabled={!canWrite}
                onChange={(e) => {
                  setContainerReturnEmail(e.target.value)
                  setEmailError(null)
                }}
                placeholder="return@example.com"
              />
              {(emailError || fieldError(fieldErrors, 'container_return_email')) && (
                <p className="mt-1 text-xs text-red-600">
                  {emailError ?? 'أدخل إيميل صحيحًا لإيميل رجوع الحاوية'}
                </p>
              )}
            </div>
          </div>

          <details className="rounded-md border border-slate-200 bg-slate-50/60 p-3">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">تفاصيل إضافية</summary>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <Label>الوكيل</Label>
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
              <div>
                <Label>تاريخ الإصدار</Label>
                <input
                  type="datetime-local"
                  dir="ltr"
                  className="input mt-1 w-full py-2"
                  value={doIssuedAt}
                  disabled={!canWrite}
                  onChange={(e) => setDoIssuedAt(e.target.value)}
                />
              </div>
              <div>
                <Label>تاريخ الانتهاء</Label>
                <input
                  type="date"
                  className="input mt-1 w-full py-2"
                  value={doExpiry}
                  disabled={!canWrite}
                  onChange={(e) => setDoExpiry(e.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <Label>ملاحظات</Label>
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
            <p className="text-sm text-slate-500">عرض فقط — التعديل متاح لقسم المندوب والصلاحيات العليا.</p>
          )}
          {canWrite && (
            <Button type="button" className="btn-primary" disabled={isPending} onClick={submit}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              حفظ إذن التسليم
            </Button>
          )}
        </>
      )}
    </section>
  )
}
