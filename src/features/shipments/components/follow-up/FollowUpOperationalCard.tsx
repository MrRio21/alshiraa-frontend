import { useEffect, useMemo, useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { AgentSelect } from '@/features/agents/components/AgentSelect'
import { useClearanceStatuses } from '@/features/master-data/hooks/useClearanceStatuses'
import { useVesselStatuses } from '@/features/master-data/hooks/useVesselStatuses'
import { useShipmentDailyUpdateHistory } from '@/features/daily-updates/hooks/useDailyUpdates'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { useShipmentUpdates } from '../../hooks/useClearanceWorkflow'
import { useFollowUpDeliveryOrder } from '../../hooks/useFollowUp'
import {
  followUpMutationError,
  useFollowUpUpdateDeliveryOrder,
  useFollowUpUpdateOperational,
} from '../../hooks/useFollowUpMutations'
import type { Shipment } from '../../types/shipment.type'
import type { ShipmentFollowUp } from '../../types/followUp.type'
import type { FollowUpCuttingStatus, FollowUpDeliveryOrderStatusCode } from '../../types/followUp.type'
import { formatShipmentDateTime } from '../../utils/shipmentTableConstants'
import { resolveLookupName } from '@/features/daily-updates/utils/dailyUpdateConstants'
import {
  buildFollowUpDeliveryOrderPayload,
  buildFollowUpUpdatePayload,
  FOLLOW_UP_CUTTING_LABELS,
  fieldError,
  isFollowUpDeliveryOrderVisible,
  isFollowUpDoLinked,
  latestFollowUpEta,
  normalizeFollowUpDoStatus,
  resolveFollowUpDeliveryOrderSource,
  toDateInputValue,
  toDateTimeLocalValue,
} from '../../utils/followUpWorkspace'
import { vesselStatusLabel } from '../../utils/followUpLabels'
import { formatClearanceStatusDisplayLabel } from '../../utils/clearanceWorkflowLabels'
import { isBulkCargo, isSeaContainer } from '../../utils/shipmentWorkflow'
import { canAttachRepresentativeDoInvoice } from '../../utils/representativeQueue'
import { ContainerReturnEirField } from '../representative/ContainerReturnEirField'
import { t } from '@/i18n/t'

interface FollowUpOperationalCardProps {
  shipment: Shipment
  followUp: ShipmentFollowUp | undefined
  followUpLoading: boolean
  followUpError: unknown
  canWriteOperational: boolean
  canWriteDo: boolean
  canSeeHistory: boolean
}

const CUTTING_OPTIONS: FollowUpCuttingStatus[] = ['not_started', 'in_progress', 'completed']

export function FollowUpOperationalCard({
  shipment,
  followUp,
  followUpLoading,
  followUpError,
  canWriteOperational,
  canWriteDo,
  canSeeHistory,
}: FollowUpOperationalCardProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canAttachEir = canAttachRepresentativeDoInvoice(hasPermission)
  const bulk = isBulkCargo(shipment)
  const { data: history, isLoading: historyLoading } = useShipmentDailyUpdateHistory(shipment.id, {
    enabled: canSeeHistory,
    skipGlobalErrorHandler: true,
  })
  const { data: legacyUpdates } = useShipmentUpdates(shipment.id, canSeeHistory)
  const { data: dedicatedDo, isSuccess: doFetchSuccess, isLoading: doLoading } = useFollowUpDeliveryOrder(
    shipment.id
  )
  const { data: clearanceData } = useClearanceStatuses({ per_page: 100 })
  const { data: vesselData } = useVesselStatuses({ per_page: 100 })
  const { mutate: saveOperational, isPending: savingOperational } = useFollowUpUpdateOperational(shipment.id)
  const { mutate: saveDeliveryOrder, isPending: savingDo } = useFollowUpUpdateDeliveryOrder(shipment.id)

  const clearanceStatuses = getPaginatedItems(clearanceData)
  const vesselStatuses = getPaginatedItems(vesselData)
  const lastEta = latestFollowUpEta(followUp, shipment)
  const nestedDo = followUp?.delivery_order
  const showDo = isFollowUpDeliveryOrderVisible({
    dedicatedRecord: dedicatedDo,
    dedicatedSuccess: doFetchSuccess,
    nested: nestedDo,
    seaContainerFallback: isSeaContainer(shipment),
  })
  const doSource = resolveFollowUpDeliveryOrderSource({
    dedicatedRecord: dedicatedDo,
    nested: nestedDo,
  })
  const showDoWrite = showDo && canWriteDo
  const showCutting = bulk || Boolean(followUp?.cutting_status)

  const [clearanceStatusId, setClearanceStatusId] = useState('')
  const [vesselStatusId, setVesselStatusId] = useState('')
  const [expectedArrivalAt, setExpectedArrivalAt] = useState('')
  const [doStatus, setDoStatus] = useState<FollowUpDeliveryOrderStatusCode>('not_linked')
  const [doNumber, setDoNumber] = useState('')
  const [doIssuedAt, setDoIssuedAt] = useState('')
  const [doExpiry, setDoExpiry] = useState('')
  const [agentId, setAgentId] = useState<number | null>(null)
  const [doNotes, setDoNotes] = useState('')
  const [cuttingStatus, setCuttingStatus] = useState<FollowUpCuttingStatus | ''>('')
  const [operationalError, setOperationalError] = useState<string | null>(null)
  const [doError, setDoError] = useState<string | null>(null)
  const [operationalFieldErrors, setOperationalFieldErrors] = useState<Record<string, string[]> | null>(null)
  const [doFieldErrors, setDoFieldErrors] = useState<Record<string, string[]> | null>(null)

  useEffect(() => {
    if (!followUp) return
    setClearanceStatusId(followUp.clearance_status_id != null ? String(followUp.clearance_status_id) : '')
    setVesselStatusId(followUp.vessel_status_id != null ? String(followUp.vessel_status_id) : '')
    setExpectedArrivalAt(toDateTimeLocalValue(followUp.follow_up_expected_arrival_at))
    setCuttingStatus(followUp.cutting_status ?? '')
  }, [followUp])

  useEffect(() => {
    if (!showDo) return
    setDoStatus(normalizeFollowUpDoStatus(doSource.status))
    setDoNumber(doSource.delivery_order_number ?? '')
    setDoIssuedAt(toDateTimeLocalValue(doSource.issued_at))
    setDoExpiry(toDateInputValue(doSource.expires_at))
    setAgentId(doSource.agent_id)
    setDoNotes(doSource.notes ?? '')
  }, [
    doSource.agent_id,
    doSource.delivery_order_number,
    doSource.expires_at,
    doSource.issued_at,
    doSource.notes,
    doSource.status,
    showDo,
  ])

  const legacyItems = getPaginatedItems(legacyUpdates)
  const doLinked = isFollowUpDoLinked(doSource.status)

  const cuttingBadge = useMemo(() => {
    const status = followUp?.cutting_status
    if (!status) return null
    return (
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
          status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
        }`}
      >
        {t(FOLLOW_UP_CUTTING_LABELS[status])}
      </span>
    )
  }, [followUp?.cutting_status])

  const saveOperationalFields = (overrides?: {
    clearanceStatusId?: string
    vesselStatusId?: string
    expectedArrivalAt?: string
    cuttingStatus?: FollowUpCuttingStatus | ''
  }) => {
    setOperationalError(null)
    setOperationalFieldErrors(null)
    saveOperational(
      buildFollowUpUpdatePayload({
        clearanceStatusId: (overrides?.clearanceStatusId ?? clearanceStatusId)
          ? Number(overrides?.clearanceStatusId ?? clearanceStatusId)
          : null,
        vesselStatusId: (overrides?.vesselStatusId ?? vesselStatusId)
          ? Number(overrides?.vesselStatusId ?? vesselStatusId)
          : null,
        followUpExpectedArrivalAt: overrides?.expectedArrivalAt ?? expectedArrivalAt,
        cuttingStatus: overrides?.cuttingStatus ?? cuttingStatus,
        includeCutting: bulk,
      }),
      {
        onError: (error) => {
          setOperationalFieldErrors(getValidationErrors(error))
          setOperationalError(followUpMutationError(error, t('فشل حفظ بيانات المتابعة')))
        },
      }
    )
  }

  const saveDoFields = () => {
    setDoError(null)
    setDoFieldErrors(null)
    saveDeliveryOrder(
      buildFollowUpDeliveryOrderPayload({
        status: doStatus,
        deliveryOrderNumber: doNumber,
        agentId,
        issuedAt: doIssuedAt,
        expiresAt: doExpiry,
        notes: doNotes,
      }),
      {
        onError: (error) => {
          setDoFieldErrors(getValidationErrors(error))
          setDoError(followUpMutationError(error, t('فشل حفظ إذن التسليم')))
        },
      }
    )
  }

  const historyItems = history ?? []

  return (
    <section className="space-y-3">
      {followUpLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      ) : followUpError ? (
        <p className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">
          {getErrorMessage(followUpError, t('تعذر تحميل بيانات المتابعة'))}
        </p>
      ) : null}

      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-800">{t('حالة الشحنة')}</h2>
            {showCutting && cuttingBadge}
          </div>
          {lastEta ? (
            <p className="text-xs text-slate-500">{t('الوصول المتوقع:')} {formatShipmentDateTime(lastEta)}</p>
          ) : (
            <p className="text-xs text-slate-400">{t('لم يُحفظ تاريخ وصول متوقع')}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="min-w-0">
            <Label>{t('حالة التخليص')}</Label>
            <select
              className="input mt-1 w-full min-w-0 py-2"
              value={clearanceStatusId}
              disabled={!canWriteOperational || savingOperational}
              onChange={(e) => {
                const value = e.target.value
                setClearanceStatusId(value)
                if (canWriteOperational) saveOperationalFields({ clearanceStatusId: value })
              }}
            >
              <option value="">{t('— اختر —')}</option>
              {clearanceStatuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {formatClearanceStatusDisplayLabel(status.name_ar, status.name_en)}
                </option>
              ))}
            </select>
            {fieldError(operationalFieldErrors, 'clearance_status_id') && (
              <p className="mt-1 text-xs text-red-600">{fieldError(operationalFieldErrors, 'clearance_status_id')}</p>
            )}
          </div>
          <div className="min-w-0">
            <Label>{t('حالة الوصول')}</Label>
            <select
              className="input mt-1 w-full min-w-0 py-2"
              value={vesselStatusId}
              disabled={!canWriteOperational || savingOperational}
              onChange={(e) => {
                const value = e.target.value
                setVesselStatusId(value)
                if (canWriteOperational) saveOperationalFields({ vesselStatusId: value })
              }}
            >
              <option value="">{t('— اختر —')}</option>
              {vesselStatuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {vesselStatusLabel(status)}
                </option>
              ))}
            </select>
            {fieldError(operationalFieldErrors, 'vessel_status_id') && (
              <p className="mt-1 text-xs text-red-600">{fieldError(operationalFieldErrors, 'vessel_status_id')}</p>
            )}
          </div>
          <div className="min-w-0">
            <Label>{t('تاريخ الوصول المتوقع')}</Label>
            <input
              type="datetime-local"
              dir="ltr"
              className="input mt-1 w-full min-w-0 max-w-full py-2"
              value={expectedArrivalAt}
              disabled={!canWriteOperational}
              onChange={(e) => setExpectedArrivalAt(e.target.value)}
              onBlur={() => {
                if (!canWriteOperational) return
                if (toDateTimeLocalValue(followUp?.follow_up_expected_arrival_at) === expectedArrivalAt) return
                saveOperationalFields()
              }}
            />
            {fieldError(operationalFieldErrors, 'follow_up_expected_arrival_at') && (
              <p className="mt-1 text-xs text-red-600">
                {fieldError(operationalFieldErrors, 'follow_up_expected_arrival_at')}
              </p>
            )}
          </div>
          {bulk && (
            <div>
              <Label>{t('حالة القص')}</Label>
              <select
                className="input mt-1 w-full py-2"
                value={cuttingStatus}
                disabled={!canWriteOperational || savingOperational}
                onChange={(e) => {
                  const value = e.target.value as FollowUpCuttingStatus | ''
                  setCuttingStatus(value)
                  if (canWriteOperational) saveOperationalFields({ cuttingStatus: value })
                }}
              >
                <option value="">{t('— اختر —')}</option>
                {CUTTING_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {t(FOLLOW_UP_CUTTING_LABELS[option])}
                  </option>
                ))}
              </select>
              {fieldError(operationalFieldErrors, 'cutting_status') && (
                <p className="mt-1 text-xs text-red-600">{fieldError(operationalFieldErrors, 'cutting_status')}</p>
              )}
            </div>
          )}
        </div>
        {operationalError && <p className="text-sm text-red-600">{operationalError}</p>}
      </div>

      {showDo && (
        <div className="card space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-800">{t('إذن التسليم')}</h2>
            <span
              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                doLinked ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
              }`}
            >
              {doLinked ? t('مربوط') : t('غير مربوط')}
            </span>
            {doSource.linked_at && (
              <span className="text-xs text-slate-500">
                
                {t('تاريخ الربط:')} {formatShipmentDateTime(doSource.linked_at)}
              </span>
            )}
          </div>
          {doLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
          ) : (
            <>
              {!canWriteDo && canWriteOperational && (
                <p className="text-xs text-slate-500">{t('إذن التسليم للعرض فقط في هذه الحالة.')}</p>
              )}
              {!canWriteOperational && canWriteDo && (
                <p className="text-xs text-slate-500">{t('يمكنك تحديث إذن التسليم فقط — بدون حالة التخليص أو موعد الوصول أو القص.')}</p>
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                <div className="min-w-0">
                  <Label>{t('حالة الربط')}</Label>
                  <select
                    className="input mt-1 w-full min-w-0 py-2"
                    value={doStatus}
                    disabled={!showDoWrite || !canWriteDo}
                    onChange={(e) => setDoStatus(e.target.value as FollowUpDeliveryOrderStatusCode)}
                  >
                    <option value="not_linked">{t('غير مربوط')}</option>
                    <option value="linked">{t('مربوط')}</option>
                  </select>
                  {fieldError(doFieldErrors, 'status') && (
                    <p className="mt-1 text-xs text-red-600">{fieldError(doFieldErrors, 'status')}</p>
                  )}
                </div>
                <div className="min-w-0">
                  <Label>{t('رقم إذن التسليم')}</Label>
                  <input
                    className="input mt-1 w-full min-w-0 py-2"
                    value={doNumber}
                    disabled={!showDoWrite || !canWriteDo}
                    onChange={(e) => setDoNumber(e.target.value)}
                  />
                </div>
                <div className="min-w-0">
                  <Label>{t('الوكيل')}</Label>
                  <AgentSelect
                    value={agentId}
                    onChange={setAgentId}
                    allowEmpty
                    disabled={!showDoWrite || !canWriteDo}
                  />
                </div>
                <div className="min-w-0">
                  <Label>{t('تاريخ الإصدار')}</Label>
                  <input
                    type="datetime-local"
                    dir="ltr"
                    className="input mt-1 w-full min-w-0 max-w-full py-2"
                    value={doIssuedAt}
                    disabled={!showDoWrite || !canWriteDo}
                    onChange={(e) => setDoIssuedAt(e.target.value)}
                  />
                </div>
                <div className="min-w-0">
                  <Label>{t('تاريخ الانتهاء')}</Label>
                  <input
                    type="date"
                    className="input mt-1 w-full min-w-0 max-w-full py-2"
                    value={doExpiry}
                    disabled={!showDoWrite || !canWriteDo}
                    onChange={(e) => setDoExpiry(e.target.value)}
                  />
                </div>
                <div className="md:col-span-2 xl:col-span-3">
                  <ContainerReturnEirField
                    shipmentId={shipment.id}
                    canAttach={showDoWrite && canWriteDo && canAttachEir}
                  />
                </div>
                <div className="md:col-span-2 xl:col-span-3">
                  <Label>{t('ملاحظات إذن التسليم')}</Label>
                  <textarea
                    className="input mt-1 min-h-[44px] w-full py-2"
                    value={doNotes}
                    disabled={!showDoWrite || !canWriteDo}
                    onChange={(e) => setDoNotes(e.target.value)}
                  />
                </div>
              </div>
              {doError && <p className="text-sm text-red-600">{doError}</p>}
              {canWriteDo && (
                <Button type="button" className="btn-primary w-full sm:w-auto" disabled={savingDo} onClick={saveDoFields}>
                  {savingDo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  
                  {t('حفظ إذن التسليم')}
                </Button>
              )}
            </>
          )}
        </div>
      )}

      {!canWriteOperational && !canWriteDo && (
        <p className="text-sm text-slate-500">{t('بيانات المتابعة للعرض فقط في هذه الحالة.')}</p>
      )}

      {canSeeHistory && (
        <details className="card p-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-800">
            
            {t('سجل التحديثات اليومية (للعرض فقط)')}
          </summary>
          <p className="mt-1 text-xs text-slate-500">{t('تاريخ/تقارير — لا يُستخدم لإكمال التخليص أو التحويل إلى النقل.')}</p>
          {historyLoading ? (
            <Loader2 className="mt-2 h-4 w-4 animate-spin text-slate-400" />
          ) : historyItems.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">{t('لا توجد تحديثات يومية')}</p>
          ) : (
            <ol className="mt-2 divide-y divide-slate-100">
              {historyItems.map((item) => (
                <li key={item.id} className="py-2 text-sm">
                  <p className="text-xs text-slate-500">{formatShipmentDateTime(item.created_at ?? item.update_date)}</p>
                  <p>{t('التخليص:')} {resolveLookupName(item.clearance_status)}</p>
                  <p>{t('السفينة:')} {resolveLookupName(item.vessel_status)}</p>
                  <p>{t('موعد الوصول:')} {item.expected_arrival_at ? formatShipmentDateTime(item.expected_arrival_at) : '—'}</p>
                  <p>{t('التحديث الظاهر:')} {item.notes?.trim() || '—'}</p>
                  {item.internal_note?.trim() ? <p>{t('ملاحظة داخلية:')} {item.internal_note}</p> : null}
                  {item.delivery_order_number || item.delivery_order_status != null ? (
                    <p>
                      
                      {t('إذن التسليم:')}{' '}
                      {item.delivery_order_status === 'linked' || item.delivery_order_status === 1
                        ? t('مربوط')
                        : t('غير مربوط')}
                      {item.delivery_order_number ? ` · ${item.delivery_order_number}` : ''}
                    </p>
                  ) : null}
                  {item.cutting_status && <p>{t('القص:')} {t(FOLLOW_UP_CUTTING_LABELS[item.cutting_status])}</p>}
                  <p className="text-xs text-slate-500">{t('بواسطة:')} {item.created_by_user?.name ?? '—'}</p>
                </li>
              ))}
            </ol>
          )}
        </details>
      )}

      {canSeeHistory && (
        <details className="card p-4">
          <summary className="cursor-pointer text-sm font-medium text-slate-700">{t('تحديثات قديمة')}</summary>
          <p className="mt-2 text-xs text-slate-500">{t('للقراءة فقط — لا يمكن إنشاء أو تعديل تحديثات من هذا القسم.')}</p>
          {legacyItems.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">{t('لا توجد تحديثات قديمة')}</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {legacyItems.map((item) => (
                <li key={item.id} className="rounded border border-slate-100 p-2 text-sm">
                  <p>{item.update_text}</p>
                  {item.internal_note && <p className="text-xs text-slate-500">{t('داخلي:')} {item.internal_note}</p>}
                  <p className="text-xs text-slate-400">
                    {item.created_by_user?.name ?? '—'} · {formatShipmentDateTime(item.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </details>
      )}
    </section>
  )
}
