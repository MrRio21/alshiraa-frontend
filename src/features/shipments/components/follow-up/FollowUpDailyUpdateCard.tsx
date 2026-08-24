import { useEffect, useMemo, useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { AgentSelect } from '@/features/agents/components/AgentSelect'
import { useClearanceStatuses } from '@/features/master-data/hooks/useClearanceStatuses'
import { useVesselStatuses } from '@/features/master-data/hooks/useVesselStatuses'
import { useShipmentDailyUpdateHistory } from '@/features/daily-updates/hooks/useDailyUpdates'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import { useShipmentUpdates } from '../../hooks/useClearanceWorkflow'
import {
  useFollowUpCreateDailyUpdate,
  followUpMutationError,
} from '../../hooks/useFollowUpMutations'
import type { Shipment } from '../../types/shipment.type'
import type { DailyUpdateCuttingStatus, DailyUpdateDoStatusCode } from '@/features/daily-updates/types/dailyUpdate.type'
import { formatShipmentDateTime } from '../../utils/shipmentTableConstants'
import { resolveLookupName } from '@/features/daily-updates/utils/dailyUpdateConstants'
import {
  buildFollowUpDailyUpdatePayload,
  buildFollowUpDoOnlyPayload,
  FOLLOW_UP_CUTTING_LABELS,
  fieldError,
  isDailyUpdateDoLinked,
  latestFollowUpEta,
  normalizeDailyUpdateDoStatus,
  toDateTimeLocalValue,
} from '../../utils/followUpWorkspace'
import { isBulkCargo, isSeaContainer } from '../../utils/shipmentWorkflow'

interface FollowUpDailyUpdateCardProps {
  shipment: Shipment
  canWriteFull: boolean
  canWriteDo: boolean
  canSeeInternalNote: boolean
}

const CUTTING_OPTIONS: DailyUpdateCuttingStatus[] = ['not_started', 'in_progress', 'completed']

export function FollowUpDailyUpdateCard({
  shipment,
  canWriteFull,
  canWriteDo,
  canSeeInternalNote,
}: FollowUpDailyUpdateCardProps) {
  const seaContainer = isSeaContainer(shipment)
  const bulk = isBulkCargo(shipment)
  const { data: history, isLoading: historyLoading } = useShipmentDailyUpdateHistory(shipment.id)
  const { data: legacyUpdates } = useShipmentUpdates(shipment.id)
  const { data: clearanceData } = useClearanceStatuses({ per_page: 100 })
  const { data: vesselData } = useVesselStatuses({ per_page: 100 })
  const { mutate: createUpdate, isPending } = useFollowUpCreateDailyUpdate(shipment.id)

  const clearanceStatuses = getPaginatedItems(clearanceData)
  const vesselStatuses = getPaginatedItems(vesselData)
  const latest = history?.[0]
  const lastEta = latestFollowUpEta(shipment, history)
  const showWrite = canWriteFull || canWriteDo

  const [clearanceStatusId, setClearanceStatusId] = useState('')
  const [vesselStatusId, setVesselStatusId] = useState('')
  const [expectedArrivalAt, setExpectedArrivalAt] = useState('')
  const [clientVisibleText, setClientVisibleText] = useState('')
  const [internalNote, setInternalNote] = useState('')
  const [isClientVisible, setIsClientVisible] = useState(true)
  const [doStatus, setDoStatus] = useState<DailyUpdateDoStatusCode>('not_linked')
  const [doNumber, setDoNumber] = useState('')
  const [doLinkedAt, setDoLinkedAt] = useState('')
  const [doIssuedAt, setDoIssuedAt] = useState('')
  const [doExpiry, setDoExpiry] = useState('')
  const [agentId, setAgentId] = useState<number | null>(null)
  const [containerReturnEmail, setContainerReturnEmail] = useState('')
  const [doNotes, setDoNotes] = useState('')
  const [cuttingStatus, setCuttingStatus] = useState<DailyUpdateCuttingStatus | ''>('')
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null)

  useEffect(() => {
    if (!latest) return
    setClearanceStatusId(latest.clearance_status_id != null ? String(latest.clearance_status_id) : '')
    setVesselStatusId(latest.vessel_status_id != null ? String(latest.vessel_status_id) : '')
    setExpectedArrivalAt(toDateTimeLocalValue(latest.expected_arrival_at))
    setClientVisibleText(latest.notes ?? '')
    setInternalNote(latest.internal_note ?? '')
    setIsClientVisible(latest.is_client_visible === true || latest.is_client_visible === 1)
    setDoStatus(normalizeDailyUpdateDoStatus(latest.delivery_order_status))
    setDoNumber(latest.delivery_order_number ?? '')
    setDoLinkedAt(toDateTimeLocalValue(latest.delivery_order_linked_at))
    setDoIssuedAt(toDateTimeLocalValue(latest.delivery_order_issued_at))
    setDoExpiry(latest.delivery_order_expiry_date?.slice(0, 10) ?? '')
    setAgentId(latest.agent_id ?? null)
    setContainerReturnEmail(latest.container_return_email ?? '')
    setDoNotes(latest.delivery_order_notes ?? '')
    setCuttingStatus(latest.cutting_status ?? '')
  }, [latest])

  const legacyItems = getPaginatedItems(legacyUpdates)
  const doLinked = isDailyUpdateDoLinked(latest?.delivery_order_status ?? doStatus)

  const cuttingBadge = useMemo(() => {
    const status = latest?.cutting_status
    if (!status) return null
    return (
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
          status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
        }`}
      >
        {FOLLOW_UP_CUTTING_LABELS[status]}
      </span>
    )
  }, [latest?.cutting_status])

  const save = () => {
    setFormError(null)
    setFieldErrors(null)
    const doFields = {
      doStatus,
      doNumber,
      doLinkedAt,
      doExpiry,
      doIssuedAt,
      agentId,
      containerReturnEmail,
      doNotes,
    }
    const payload = canWriteFull
      ? buildFollowUpDailyUpdatePayload({
          shipment,
          clearanceStatusId: clearanceStatusId ? Number(clearanceStatusId) : null,
          vesselStatusId: vesselStatusId ? Number(vesselStatusId) : null,
          expectedArrivalAt,
          clientVisibleText,
          internalNote,
          isClientVisible,
          cuttingStatus,
          ...doFields,
        })
      : buildFollowUpDoOnlyPayload(doFields)

    createUpdate(payload, {
      onError: (error) => {
        setFieldErrors(getValidationErrors(error))
        setFormError(followUpMutationError(error, 'فشل حفظ التحديث اليومي'))
      },
    })
  }

  return (
    <section className="card space-y-4 border-navy-200 p-5 shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-800">التحديث اليومي</h2>
          <p className="text-sm text-slate-500">المهمة الأساسية لمتابعة العميل — الحالة وموعد الوصول وإذن التسليم</p>
        </div>
        {lastEta ? (
          <div className="rounded-md border border-navy-100 bg-navy-50 px-3 py-2 text-sm">
            <p className="text-xs text-slate-500">آخر موعد وصول متوقع</p>
            <p className="font-semibold text-navy-800">{formatShipmentDateTime(lastEta)}</p>
          </div>
        ) : (
          <p className="text-xs text-slate-500">لم يُحفظ موعد وصول من المتابعة بعد</p>
        )}
      </div>

      {seaContainer && (
        <div
          className={`rounded-md border px-3 py-2 text-sm font-medium ${
            doLinked
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {doLinked ? 'إذن التسليم مربوط' : 'إذن التسليم غير مربوط'}
        </div>
      )}

      {bulk && cuttingBadge}

      {showWrite ? (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
          {canWriteFull && (
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <Label>حالة التخليص</Label>
                  <select
                    className="input mt-1 w-full"
                    value={clearanceStatusId}
                    onChange={(e) => setClearanceStatusId(e.target.value)}
                  >
                    <option value="">— اختر —</option>
                    {clearanceStatuses.map((status) => (
                      <option key={status.id} value={status.id}>
                        {status.name_ar ?? status.name_en ?? status.id}
                      </option>
                    ))}
                  </select>
                  {fieldError(fieldErrors, 'clearance_status_id') && (
                    <p className="mt-1 text-xs text-red-600">{fieldError(fieldErrors, 'clearance_status_id')}</p>
                  )}
                </div>
                <div>
                  <Label>حالة السفينة</Label>
                  <select
                    className="input mt-1 w-full"
                    value={vesselStatusId}
                    onChange={(e) => setVesselStatusId(e.target.value)}
                  >
                    <option value="">— اختر —</option>
                    {vesselStatuses.map((status) => (
                      <option key={status.id} value={status.id}>
                        {status.name_ar ?? status.name_en ?? status.id}
                      </option>
                    ))}
                  </select>
                  {fieldError(fieldErrors, 'vessel_status_id') && (
                    <p className="mt-1 text-xs text-red-600">{fieldError(fieldErrors, 'vessel_status_id')}</p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <Label>موعد الوصول المتوقع</Label>
                  <input
                    type="datetime-local"
                    dir="ltr"
                    className="input mt-1 w-full"
                    value={expectedArrivalAt}
                    onChange={(e) => setExpectedArrivalAt(e.target.value)}
                  />
                  {fieldError(fieldErrors, 'expected_arrival_at') && (
                    <p className="mt-1 text-xs text-red-600">{fieldError(fieldErrors, 'expected_arrival_at')}</p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <Label>تحديث ظاهر للعميل</Label>
                  <textarea
                    className="input mt-1 min-h-[70px] w-full"
                    value={clientVisibleText}
                    onChange={(e) => setClientVisibleText(e.target.value)}
                  />
                  {fieldError(fieldErrors, 'notes') && (
                    <p className="mt-1 text-xs text-red-600">{fieldError(fieldErrors, 'notes')}</p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <Label>ملاحظة داخلية</Label>
                  <textarea
                    className="input mt-1 min-h-[60px] w-full"
                    value={internalNote}
                    onChange={(e) => setInternalNote(e.target.value)}
                  />
                  {fieldError(fieldErrors, 'internal_note') && (
                    <p className="mt-1 text-xs text-red-600">{fieldError(fieldErrors, 'internal_note')}</p>
                  )}
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isClientVisible}
                  onChange={(e) => setIsClientVisible(e.target.checked)}
                />
                تحديث ظاهر للعميل
              </label>
              {bulk && (
                <div>
                  <Label>حالة القص</Label>
                  <select
                    className="input mt-1 w-full max-w-xs"
                    value={cuttingStatus}
                    onChange={(e) => setCuttingStatus(e.target.value as DailyUpdateCuttingStatus | '')}
                  >
                    <option value="">— اختر —</option>
                    {CUTTING_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {FOLLOW_UP_CUTTING_LABELS[option]}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          {seaContainer && (canWriteFull || canWriteDo) && (
            <div className="space-y-3 border-t border-slate-200 pt-3">
              <p className="text-sm font-semibold text-slate-800">إذن التسليم (Daily Updates)</p>
              {!canWriteFull && canWriteDo && (
                <p className="text-xs text-slate-500">يمكنك تحديث إذن التسليم فقط — بدون باقي حقول التحديث اليومي.</p>
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <Label>حالة الربط</Label>
                  <select
                    className="input mt-1 w-full"
                    value={doStatus}
                    onChange={(e) => setDoStatus(e.target.value as DailyUpdateDoStatusCode)}
                  >
                    <option value="not_linked">غير مربوط</option>
                    <option value="linked">مربوط</option>
                  </select>
                </div>
                <div>
                  <Label>رقم إذن التسليم</Label>
                  <input
                    className="input mt-1 w-full"
                    value={doNumber}
                    onChange={(e) => setDoNumber(e.target.value)}
                  />
                </div>
                <div>
                  <Label>تاريخ/وقت الربط</Label>
                  <input
                    type="datetime-local"
                    dir="ltr"
                    className="input mt-1 w-full"
                    value={doLinkedAt}
                    onChange={(e) => setDoLinkedAt(e.target.value)}
                  />
                </div>
                <div>
                  <Label>الوكيل</Label>
                  <AgentSelect value={agentId} onChange={setAgentId} allowEmpty />
                </div>
                <div>
                  <Label>تاريخ الإصدار</Label>
                  <input
                    type="datetime-local"
                    dir="ltr"
                    className="input mt-1 w-full"
                    value={doIssuedAt}
                    onChange={(e) => setDoIssuedAt(e.target.value)}
                  />
                </div>
                <div>
                  <Label>تاريخ الانتهاء</Label>
                  <input
                    type="date"
                    className="input mt-1 w-full"
                    value={doExpiry}
                    onChange={(e) => setDoExpiry(e.target.value)}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>بريد إرجاع الحاوية</Label>
                  <input
                    type="email"
                    className="input mt-1 w-full"
                    value={containerReturnEmail}
                    onChange={(e) => setContainerReturnEmail(e.target.value)}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>ملاحظات إذن التسليم</Label>
                  <textarea
                    className="input mt-1 min-h-[54px] w-full"
                    value={doNotes}
                    onChange={(e) => setDoNotes(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {formError && (
            <p className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">{formError}</p>
          )}
          <Button type="button" className="btn-primary" disabled={isPending} onClick={save}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            حفظ التحديث
          </Button>
        </div>
      ) : (
        <p className="text-sm text-slate-500">التحديث اليومي للعرض فقط في هذه الحالة.</p>
      )}

      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-800">سجل التحديثات اليومية</h3>
        {historyLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
        ) : !history?.length ? (
          <p className="text-sm text-slate-500">لا توجد تحديثات يومية بعد</p>
        ) : (
          <ol className="space-y-2">
            {history.map((item) => (
              <li key={item.id} className="rounded-md border border-slate-200 p-3 text-sm">
                <p className="text-xs text-slate-500">{formatShipmentDateTime(item.created_at ?? item.update_date)}</p>
                <p>التخليص: {resolveLookupName(item.clearance_status)}</p>
                <p>السفينة: {resolveLookupName(item.vessel_status)}</p>
                <p>موعد الوصول: {item.expected_arrival_at ? formatShipmentDateTime(item.expected_arrival_at) : '—'}</p>
                <p>التحديث الظاهر: {item.notes?.trim() || '—'}</p>
                {canSeeInternalNote && <p>ملاحظة داخلية: {item.internal_note?.trim() || '—'}</p>}
                {seaContainer && (
                  <p>
                    إذن التسليم:{' '}
                    {isDailyUpdateDoLinked(item.delivery_order_status) ? 'مربوط' : 'غير مربوط'}
                    {item.delivery_order_number ? ` · ${item.delivery_order_number}` : ''}
                  </p>
                )}
                {bulk && item.cutting_status && (
                  <p>القص: {FOLLOW_UP_CUTTING_LABELS[item.cutting_status]}</p>
                )}
                <p className="text-xs text-slate-500">بواسطة: {item.created_by_user?.name ?? '—'}</p>
              </li>
            ))}
          </ol>
        )}
      </div>

      <details className="rounded-md border border-slate-200 p-3">
        <summary className="cursor-pointer text-sm font-medium text-slate-700">تحديثات قديمة</summary>
        <p className="mt-2 text-xs text-slate-500">للقراءة فقط — لا يمكن إنشاء أو تعديل تحديثات من هذا القسم.</p>
        {legacyItems.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">لا توجد تحديثات قديمة</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {legacyItems.map((item) => (
              <li key={item.id} className="rounded border border-slate-100 p-2 text-sm">
                <p>{item.update_text}</p>
                {canSeeInternalNote && item.internal_note && (
                  <p className="text-xs text-slate-500">داخلي: {item.internal_note}</p>
                )}
                <p className="text-xs text-slate-400">
                  {item.created_by_user?.name ?? '—'} · {formatShipmentDateTime(item.created_at)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </details>
    </section>
  )
}
