import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CircleUserRound, Loader2, Save, Send, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Can } from '@/components/shared/Can'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useClearanceStatuses } from '@/features/master-data/hooks/useClearanceStatuses'
import { useAuthStore } from '@/store/authStore'
import { useContainers } from '../hooks/useContainers'
import { useShipment } from '../hooks/useShipments'
import {
  useCreateShipmentClearance,
  useShipmentAssignmentHistory,
  useShipmentClearance,
  useShipmentDocuments,
  useShipmentStageHistory,
  useTransferShipmentStage,
  useUpdateShipmentClearance,
} from '../hooks/useClearanceWorkflow'
import type { ShipmentAssignmentLog, ShipmentStageLog } from '../types/clearanceWorkflow.type'
import { CARGO_FORM_LABELS, CONTAINER_STATUS_LABELS, SHIPMENT_MODE_LABELS, STAGE_COLORS } from '../utils/shipmentLabels'
import { formatShipmentDate, formatShipmentDateTime } from '../utils/shipmentTableConstants'
import { isHttpStatus } from '../utils/shipmentDetailPresentation'
import { isCurrentShipmentAssignee } from '../utils/shipmentWorkflow'

const ENTRY_CLEARANCE_STATUS_OPTIONS = [
  { id: 1, label: 'تفتيش ومعاينة' },
  { id: 2, label: 'انتهاء الإجراءات' },
  { id: 3, label: 'سداد الرسوم' },
] as const

function hasText(value: unknown): boolean {
  return typeof value === 'string' ? value.trim().length > 0 : value != null
}

function row(label: string, value: string) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 text-sm last:border-b-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800 text-left">{value}</span>
    </div>
  )
}

function formatBytes(size: number | null | undefined): string {
  if (size == null) return '—'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function assignmentByStage(history: ShipmentAssignmentLog[] | undefined) {
  const map = new Map<string, ShipmentAssignmentLog>()
  for (const item of history ?? []) {
    if (!item.stage) continue
    if (!map.has(item.stage)) map.set(item.stage, item)
  }
  return map
}

function historyStageLabel(stage: string | null) {
  if (!stage) return '—'
  if (stage === 'entry') return 'الإدخال'
  if (stage === 'follow_up') return 'خدمة العملاء'
  if (stage === 'operation') return 'التشغيل'
  if (stage === 'transport') return 'النقل'
  if (stage === 'yard') return 'الساحة'
  if (stage === 'closure') return 'الإغلاق'
  if (stage === 'closed') return 'مغلقة'
  if (stage === 'cancelled') return 'ملغاة'
  return stage
}

export function MyEntryShipmentWorkspacePage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const shipmentId = id ? Number.parseInt(id, 10) : 0

  const [bayanNumber, setBayanNumber] = useState('')
  const [selectedClearanceStatusId, setSelectedClearanceStatusId] = useState<string>('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)
  const [transferError, setTransferError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const { data: shipment, isLoading, error } = useShipment(shipmentId)
  const { data: clearance, isLoading: clearanceLoading } = useShipmentClearance(shipmentId, shipmentId > 0)
  const { data: stageHistory, isLoading: stageHistoryLoading } = useShipmentStageHistory(shipmentId, shipmentId > 0)
  const { data: assignmentHistory } = useShipmentAssignmentHistory(shipmentId, shipmentId > 0)
  const { data: containers, isLoading: containersLoading } = useContainers(
    shipmentId,
    shipmentId > 0 && shipment?.cargo_form === 'container'
  )
  const { data: documentsData, isLoading: documentsLoading } = useShipmentDocuments(shipmentId, shipmentId > 0)
  const { data: clearanceStatusesData, isLoading: clearanceStatusesLoading } = useClearanceStatuses({
    per_page: 100,
  })
  const { mutate: createClearance, isPending: creating } = useCreateShipmentClearance(shipmentId)
  const { mutate: updateClearance, isPending: updating } = useUpdateShipmentClearance(shipmentId)
  const { mutate: transferStage, isPending: transferring } = useTransferShipmentStage(shipmentId, {
    getSuccessMessage: () => 'تم تحويل المعاملة إلى خدمة العملاء بنجاح',
  })

  const savedBayan = clearance?.bayan_number ?? shipment?.bayan_number ?? ''
  const savedClearanceStatusId = clearance?.clearance_status_id ?? shipment?.clearance_status_id ?? null
  const isAssignedToCurrentUser = isCurrentShipmentAssignee(shipment, user)
  const canCreateBayan =
    isAssignedToCurrentUser && hasPermission('shipment-clearances.store') && !clearance
  const canUpdateBayan =
    isAssignedToCurrentUser && hasPermission('shipment-clearances.update') && !!clearance
  const canSaveBayan = canCreateBayan || canUpdateBayan
  const canTransfer = isAssignedToCurrentUser && hasPermission('shipment-stages.transfer')
  const bayanExists = Boolean(savedBayan.trim())
  const clearanceStatusExists = savedClearanceStatusId != null
  const isSaving = creating || updating
  const stageColor = STAGE_COLORS.entry
  const assignmentMap = useMemo(() => assignmentByStage(assignmentHistory), [assignmentHistory])
  const documents = getPaginatedItems(documentsData)
  const clearanceStatuses = getPaginatedItems(clearanceStatusesData)
  const statusOptions = useMemo(() => {
    return ENTRY_CLEARANCE_STATUS_OPTIONS.map((option) => {
      const match = clearanceStatuses.find((status) => status.id === option.id)
      return { ...option, exists: Boolean(match), value: String(option.id) }
    })
  }, [clearanceStatuses])
  const missingRequiredStatuses = statusOptions.filter((option) => !option.exists).map((option) => option.id)
  const savedStatusOption = statusOptions.find((option) => option.id === savedClearanceStatusId)
  const canSubmitEntryData =
    canSaveBayan &&
    bayanNumber.trim().length > 0 &&
    selectedClearanceStatusId.length > 0 &&
    statusOptions.some((option) => option.value === selectedClearanceStatusId && option.exists)
  const shouldRedirectToGeneral = Boolean(shipment && shipment.current_stage !== 'entry')

  useEffect(() => {
    setBayanNumber(savedBayan)
  }, [savedBayan])

  useEffect(() => {
    setSelectedClearanceStatusId(savedClearanceStatusId != null ? String(savedClearanceStatusId) : '')
  }, [savedClearanceStatusId])

  useEffect(() => {
    if (!missingRequiredStatuses.length) return
    console.warn(
      `[Entry Pilot] Missing clearance status IDs in API response: ${missingRequiredStatuses.join(', ')}`
    )
  }, [missingRequiredStatuses])

  useEffect(() => {
    if (shouldRedirectToGeneral && shipment) {
      navigate(`/shipments/${shipment.id}`, { replace: true })
    }
  }, [navigate, shipment, shouldRedirectToGeneral])

  if (isLoading) {
    return (
      <div className="space-y-4 animate-slide-up">
        <div className="card p-4">
          <div className="h-5 w-56 rounded bg-slate-100" />
          <div className="mt-3 h-4 w-72 rounded bg-slate-100" />
          <div className="mt-2 h-4 w-64 rounded bg-slate-100" />
        </div>
        <div className="card p-4">
          <div className="h-5 w-40 rounded bg-slate-100" />
          <div className="mt-3 h-10 w-full rounded bg-slate-100" />
        </div>
      </div>
    )
  }

  if (error && isHttpStatus(error, 404)) {
    return <div className="card p-6 text-center text-slate-600">الشحنة غير موجودة</div>
  }

  if (error && isHttpStatus(error, 403)) {
    return (
      <div className="card p-6 text-center">
        <p className="font-medium text-red-600">ليست لديك صلاحية لعرض هذه الشحنة</p>
        <p className="text-sm text-slate-500 mt-2">صلاحية `shipments.show` مطلوبة</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-6 text-center">
        <p className="font-medium text-red-600">تعذر تحميل بيانات المعاملة</p>
        <p className="text-sm text-slate-500 mt-2">
          {getErrorMessage(error, 'تحقق من الشبكة ثم أعد المحاولة')}
        </p>
      </div>
    )
  }

  if (!shipment || shouldRedirectToGeneral) return null

  const summaryRows = [
    ['العميل', shipment.client?.name_ar ?? shipment.client?.name_en ?? ''],
    ['العميل الفرعي', shipment.sub_client?.name_ar ?? shipment.sub_client?.name_en ?? ''],
    ['البوليصة', shipment.bl_number ?? ''],
    ['وسيلة الشحن', SHIPMENT_MODE_LABELS[shipment.shipment_mode]],
    ['شكل الشحنة', CARGO_FORM_LABELS[shipment.cargo_form]],
    ['منفذ الدخول', shipment.port_of_entry?.name_ar ?? shipment.port_of_entry?.name ?? ''],
    ['الترمنل', shipment.terminal?.name_ar ?? shipment.terminal?.name ?? ''],
    ['عدد الحاويات/الطرود', String(shipment.containers_count ?? shipment.packages_count ?? '')],
    ['الوزن الإجمالي', shipment.gross_weight != null ? String(shipment.gross_weight) : ''],
    ['تاريخ الوصول المتوقع', formatShipmentDate(shipment.expected_arrival_date ?? shipment.expected_arrival_at)],
  ].filter((item) => hasText(item[1]) && item[1] !== '—')

  const extraRows = [
    ['ميناء الشحن', shipment.port_of_loading?.name_ar ?? shipment.port_of_loading?.name ?? ''],
    ['المورد', shipment.supplier?.name_ar ?? shipment.supplier?.name ?? ''],
    ['الوكيل', shipment.agent?.name_ar ?? shipment.agent?.name ?? ''],
    ['الخط الملاحي', shipment.shipping_line?.name_ar ?? shipment.shipping_line?.name ?? ''],
  ].filter((item) => hasText(item[1]))

  const saveBayan = () => {
    if (isSaving) return
    if (!bayanNumber.trim()) {
      setFormError('رقم البيان مطلوب')
      return
    }
    const selectedStatusId = Number.parseInt(selectedClearanceStatusId, 10)
    if (!Number.isFinite(selectedStatusId)) {
      setFormError('حالة الشحنة مطلوبة')
      return
    }
    const selectedAllowedOption = statusOptions.find((option) => option.id === selectedStatusId && option.exists)
    if (!selectedAllowedOption) {
      setFormError('حالة الشحنة المحددة غير متاحة في البيانات المرجعية')
      return
    }
    setFormError(null)
    setSaveSuccess(null)
    const onSuccess = () => {
      setSaveSuccess('تم حفظ بيانات الإدخال وتحديث البيانات من الخادم')
    }
    const onError = (mutationError: unknown) => {
      setFormError(getErrorMessage(mutationError, 'تعذر حفظ رقم البيان'))
    }
    if (clearance) {
      updateClearance(
        { bayan_number: bayanNumber, clearance_status_id: selectedStatusId },
        { onSuccess, onError }
      )
      return
    }
    createClearance(
      { bayan_number: bayanNumber, clearance_status_id: selectedStatusId },
      { onSuccess, onError }
    )
  }

  const submitTransfer = () => {
    if (!bayanExists || !clearanceStatusExists || transferring) return
    setTransferError(null)
    transferStage(
      { to_stage: 'follow_up' },
      {
        onSuccess: () => {
          setConfirmOpen(false)
          navigate('/shipments/my', { replace: true })
        },
        onError: (mutationError: unknown) => {
          setTransferError(getErrorMessage(mutationError, 'تعذر التحويل إلى خدمة العملاء'))
        },
      }
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 animate-slide-up">
      <section className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/shipments/my" className="text-sm font-medium text-navy-700 hover:underline">
            معاملاتي ←
          </Link>
          <p className="mono text-xs font-semibold text-slate-700">
            {shipment.transaction_number ?? `#${shipment.id}`}
          </p>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
          <p><span className="text-slate-500">العميل:</span> <span className="font-medium text-slate-800">{shipment.client?.name_ar ?? shipment.client?.name_en ?? '—'}</span></p>
          <p><span className="text-slate-500">البوليصة:</span> <span className="font-medium text-slate-800 mono">{shipment.bl_number ?? '—'}</span></p>
          <p>
            <span className="text-slate-500">المرحلة:</span>{' '}
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${stageColor.bg} ${stageColor.text}`}>
              الإدخال
            </span>
          </p>
          <p><span className="text-slate-500">المسؤول:</span> <span className="font-medium text-slate-800">{shipment.current_assignee?.name ?? '—'}</span></p>
          <p className="md:col-span-2"><span className="text-slate-500">تاريخ التعيين:</span> <span className="font-medium text-slate-800">{formatShipmentDateTime(shipment.current_assignment_started_at)}</span></p>
        </div>
      </section>

      <section className="card p-4">
        <div className="mb-3">
          <h2 className="text-base font-bold text-slate-800">مهمة الإدخال</h2>
          <p className="text-xs text-slate-500">حفظ البيان ثم التحويل إلى خدمة العملاء</p>
        </div>

        {!isAssignedToCurrentUser && (
          <p className="mb-3 rounded-md border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">
            المعاملة ليست مخصصة لك حالياً، العرض للقراءة فقط.
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-md border border-slate-200 p-3">
            <div>
              <h3 className="font-semibold text-slate-800">رقم البيان</h3>
              <p className="text-xs text-slate-500">
                {savedBayan ? `القيمة المحفوظة: ${savedBayan}` : 'لا يوجد بيان محفوظ بعد'}
              </p>
            </div>
            {clearanceLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-navy-700" />
            ) : canSaveBayan ? (
              <>
                <div>
                  <Label htmlFor="pilot-bayan-number">رقم البيان</Label>
                  <input
                    id="pilot-bayan-number"
                    className="input mt-1 w-full"
                    value={bayanNumber}
                    onChange={(event) => setBayanNumber(event.target.value)}
                    disabled={isSaving}
                    dir="ltr"
                  />
                </div>
                <div>
                  <Label htmlFor="pilot-clearance-status">حالة الشحنة</Label>
                  <select
                    id="pilot-clearance-status"
                    className="input mt-1 w-full"
                    value={selectedClearanceStatusId}
                    onChange={(event) => setSelectedClearanceStatusId(event.target.value)}
                    disabled={isSaving || clearanceStatusesLoading}
                  >
                    <option value="">اختر حالة الشحنة</option>
                    {statusOptions.map((option) => (
                      <option key={option.id} value={option.value} disabled={!option.exists}>
                        {option.label}
                        {!option.exists ? ' (غير متاحة في البيانات المرجعية)' : ''}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-500">
                    {savedStatusOption
                      ? `الحالة المحفوظة: ${savedStatusOption.label}`
                      : 'لا توجد حالة شحنة محفوظة بعد'}
                  </p>
                  {missingRequiredStatuses.length > 0 && (
                    <p className="mt-1 text-xs text-amber-700">
                      تنبيه تطويري: بعض حالات الشحنة غير متاحة من API (IDs: {missingRequiredStatuses.join(', ')})
                    </p>
                  )}
                </div>
                {formError && <p className="text-sm text-red-600">{formError}</p>}
                {saveSuccess && <p className="text-sm text-emerald-700">{saveSuccess}</p>}
                <Button
                  type="button"
                  className="btn-primary w-full sm:w-auto"
                  disabled={isSaving || !canSubmitEntryData}
                  onClick={saveBayan}
                >
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  حفظ بيانات الإدخال
                </Button>
              </>
            ) : (
              <div className="space-y-2">
                <p className="mono text-sm text-slate-700">{savedBayan || 'لا يوجد رقم بيان محفوظ'}</p>
                <div>
                  <p className="text-xs text-slate-500">حالة الشحنة</p>
                  <p className="text-sm text-slate-700">{savedStatusOption?.label ?? 'لا توجد حالة شحنة محفوظة بعد'}</p>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-md border border-slate-200 p-3">
            <div>
              <h3 className="font-semibold text-slate-800">إكمال مرحلة الإدخال</h3>
              <p className="text-xs text-slate-500">الوجهة: خدمة العملاء</p>
            </div>
            {shipment.client_follow_up_user?.name ? (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-xs font-semibold text-emerald-700">الموظف التالي</p>
                <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-emerald-900">
                  <CircleUserRound className="h-4 w-4" />
                  {shipment.client_follow_up_user.name}
                </p>
              </div>
            ) : (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-semibold text-amber-700">الموظف التالي</p>
                <p className="mt-1 flex items-center gap-2 text-sm font-medium text-amber-900">
                  <TriangleAlert className="h-4 w-4" />
                  لا يوجد موظف خدمة عملاء محدد من إعدادات العميل
                </p>
              </div>
            )}
            {!bayanExists && (
              <p className="rounded-md border border-amber-100 bg-amber-50 p-2 text-sm text-amber-800">
                يجب حفظ رقم البيان قبل التحويل.
              </p>
            )}
            {!clearanceStatusExists && (
              <p className="rounded-md border border-amber-100 bg-amber-50 p-2 text-sm text-amber-800">
                يجب توفر حالة شحنة محفوظة قبل التحويل.
              </p>
            )}
            {transferError && <p className="text-sm text-red-600">{transferError}</p>}
            {canTransfer ? (
              <Button
                type="button"
                className="btn-primary w-full sm:w-auto"
                disabled={!bayanExists || !clearanceStatusExists || transferring}
                onClick={() => setConfirmOpen(true)}
              >
                {transferring ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                تحويل إلى خدمة العملاء
              </Button>
            ) : (
              <p className="text-sm text-slate-500">إجراء التحويل غير متاح حسب الصلاحيات الحالية.</p>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="card p-4 lg:col-span-2">
          <h3 className="mb-2 font-semibold text-slate-800">ملخص الشحنة</h3>
          {summaryRows.length === 0 ? (
            <p className="text-sm text-slate-500">لا توجد بيانات ملخص متاحة.</p>
          ) : (
            <div>{summaryRows.map((item) => <div key={item[0]}>{row(item[0], item[1])}</div>)}</div>
          )}
          {extraRows.length > 0 && (
            <details className="mt-3 rounded-md border border-slate-200 p-2">
              <summary className="cursor-pointer text-sm font-medium text-slate-700">تفاصيل إضافية</summary>
              <div className="mt-2">{extraRows.map((item) => <div key={item[0]}>{row(item[0], item[1])}</div>)}</div>
            </details>
          )}
        </section>

        <section className="card p-4 space-y-3">
          <h3 className="font-semibold text-slate-800">المستندات</h3>
          <Can permission="documents.index" fallback={<p className="text-sm text-slate-500">لا تملك صلاحية عرض المستندات.</p>}>
            {documentsLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
            ) : documents.length === 0 ? (
              <p className="text-sm text-slate-500">لا توجد مستندات مرفقة</p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div key={doc.id} className="rounded-md border border-slate-200 p-2 text-sm">
                    <p className="font-medium text-slate-800">{doc.document_type?.name_ar ?? `#${doc.document_type_id}`}</p>
                    <p className="text-xs text-slate-600">{doc.original_name ?? '—'} · {formatBytes(doc.file_size)}</p>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-xs text-slate-500">{formatShipmentDate(doc.created_at)}</span>
                      <Can permission="documents.show" fallback={<span className="text-xs text-slate-400">لا يتوفر تنزيل</span>}>
                        {doc.file_url ? (
                          <a href={doc.file_url} target="_blank" rel="noreferrer" className="text-xs font-medium text-navy-700 hover:underline">
                            تنزيل
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">لا يتوفر ملف</span>
                        )}
                      </Can>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Can>
        </section>
      </div>

      <section className="card p-4">
        <details open>
          <summary className="cursor-pointer font-semibold text-slate-800">الحاويات</summary>
          <div className="mt-3">
            {shipment.cargo_form !== 'container' ? (
              <p className="text-sm text-slate-500">غير منطبق على هذه الشحنة.</p>
            ) : containersLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
            ) : (containers ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">لا توجد حاويات مسجلة</p>
            ) : (
              <div className="space-y-2">
                {(containers ?? []).map((container) => (
                  <div key={container.id} className="rounded-md border border-slate-200 p-2 text-sm">
                    <p className="mono font-medium text-slate-800">{container.container_number}</p>
                    <p className="text-slate-600">
                      {[container.container_size, container.container_type].filter(Boolean).join('/')}
                      {container.seal_number ? ` · ختم: ${container.seal_number}` : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      {CONTAINER_STATUS_LABELS[container.current_status as keyof typeof CONTAINER_STATUS_LABELS] ?? container.current_status}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </details>
      </section>

      <section className="card p-4">
        <details>
          <summary className="cursor-pointer font-semibold text-slate-800">سجل المعاملة</summary>
          <div className="mt-3">
            <Can permission="shipment-stages.index" fallback={<p className="text-sm text-slate-500">لا تملك صلاحية عرض السجل.</p>}>
              {stageHistoryLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
              ) : !stageHistory?.length ? (
                <p className="text-sm text-slate-500">لا يوجد سجل مراحل بعد</p>
              ) : (
                <div className="space-y-2">
                  {stageHistory.map((item: ShipmentStageLog) => {
                    const assigned = assignmentMap.get(item.to_stage)
                    return (
                      <div key={item.id} className="rounded-md border border-slate-200 p-2 text-sm">
                        <p className="text-slate-700">
                          {historyStageLabel(item.from_stage)} ← {historyStageLabel(item.to_stage)}
                        </p>
                        <p className="text-xs text-slate-500">
                          المنفذ: {item.changed_by_user?.name ?? '—'} · المسؤول: {assigned?.to_user?.name ?? '—'}
                        </p>
                        <p className="text-xs text-slate-500">{formatShipmentDateTime(item.created_at)}</p>
                      </div>
                    )
                  })}
                </div>
              )}
            </Can>
          </div>
        </details>
      </section>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تأكيد التحويل إلى خدمة العملاء</DialogTitle>
            <DialogDescription>سيتم إغلاق تعديل قسم الإدخال بعد نجاح التحويل.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-slate-700">
            <p>رقم المعاملة: <span className="mono">{shipment.transaction_number ?? `#${shipment.id}`}</span></p>
            <p>رقم البيان: <span className="mono font-medium">{savedBayan || '—'}</span></p>
            <p>الوجهة: <span className="font-medium">خدمة العملاء</span></p>
            <p>الموظف التالي: <span className="font-medium">{shipment.client_follow_up_user?.name ?? 'غير محدد'}</span></p>
            <p className="rounded-md border border-amber-100 bg-amber-50 p-2 text-amber-800">
              بعد التحويل لن تتمكن من تعديل بيانات الإدخال لهذه المعاملة.
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={transferring} onClick={() => setConfirmOpen(false)}>
              إلغاء
            </Button>
            <Button type="button" className="btn-primary" disabled={transferring} onClick={submitTransfer}>
              {transferring ? <Loader2 className="h-4 w-4 animate-spin" /> : 'تأكيد التحويل'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
