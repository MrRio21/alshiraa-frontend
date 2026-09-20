import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, CircleUserRound, Loader2, Save, Send, TriangleAlert } from 'lucide-react'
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
import { useDocumentTypes } from '@/features/document-types/hooks/useDocumentTypes'
import { useAuthStore } from '@/store/authStore'
import { useContainers } from '../hooks/useContainers'
import { useShipment } from '../hooks/useShipments'
import { EntryDocumentsCard } from './detail/EntryDocumentsCard'
import { EntryDocumentSlot } from './detail/EntryDocumentSlot'
import { ClientAttachmentsSection } from '@/features/clients/components/ClientAttachmentsSection'
import { ShipmentInvoicesSection } from './invoices/ShipmentInvoicesSection'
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
import { CARGO_FORM_LABELS, CONTAINER_STATUS_LABELS, HOUSE_BL_LABEL, SHIPMENT_MODE_LABELS, STAGE_COLORS, showsHouseBl } from '../utils/shipmentLabels'
import { formatShipmentDate, formatShipmentDateTime } from '../utils/shipmentTableConstants'
import { isHttpStatus } from '../utils/shipmentDetailPresentation'
import { isCurrentShipmentAssignee } from '../utils/shipmentWorkflow'
import { ENTRY_DOCUMENT_SLOTS, findEntryDocument, findEntryDocumentType } from '../utils/entryDocuments'
import { t } from '@/i18n/t'

const BAYAN_DOCUMENT_SLOT = ENTRY_DOCUMENT_SLOTS.find((slot) => slot.kind === 'bayan')!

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
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-2 text-sm last:border-b-0 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className="min-w-0 break-words font-medium text-slate-800 sm:text-end">{value}</span>
    </div>
  )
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
  if (stage === 'entry') return t('الإدخال')
  if (stage === 'follow_up') return t('خدمة العملاء')
  if (stage === 'operation') return t('التشغيل')
  if (stage === 'transport') return t('النقل')
  if (stage === 'yard') return t('الساحة')
  if (stage === 'closure') return t('جاهزة للحسابات')
  if (stage === 'closed') return t('مغلقة')
  if (stage === 'settled') return t('مسوّاة')
  if (stage === 'cancelled') return t('ملغاة')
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
  const { data: clearanceStatusesData, isLoading: clearanceStatusesLoading } = useClearanceStatuses({
    per_page: 100,
  })
  const { data: documentsData, isLoading: documentsLoading } = useShipmentDocuments(
    shipmentId,
    shipmentId > 0
  )
  const { data: documentTypesData, isLoading: documentTypesLoading } = useDocumentTypes({
    per_page: 100,
    status: 'active',
  })
  const { mutate: createClearance, isPending: creating } = useCreateShipmentClearance(shipmentId)
  const { mutate: updateClearance, isPending: updating } = useUpdateShipmentClearance(shipmentId)
  const { mutate: transferStage, isPending: transferring } = useTransferShipmentStage(shipmentId, {
    getSuccessMessage: () => t('تم تحويل المعاملة إلى خدمة العملاء بنجاح'),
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
  const shipmentDocuments = getPaginatedItems(documentsData)
  const documentTypes = getPaginatedItems(documentTypesData)
  const bayanDocument = findEntryDocument(shipmentDocuments, 'bayan')
  const bayanDocumentExists = Boolean(bayanDocument)
  const bayanCatalogType = findEntryDocumentType(documentTypes, 'bayan')
  const bayanDocumentTypeId = bayanDocument?.document_type_id ?? bayanCatalogType?.id ?? null
  const bayanTypeMissing = !bayanCatalogType && !bayanDocument?.document_type_id
  const canWriteDocuments = isAssignedToCurrentUser && hasPermission('documents.store')
  const isSaving = creating || updating
  const stageColor = STAGE_COLORS.entry
  const assignmentMap = useMemo(() => assignmentByStage(assignmentHistory), [assignmentHistory])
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
    return <div className="card p-6 text-center text-slate-600">{t('الشحنة غير موجودة')}</div>
  }

  if (error && isHttpStatus(error, 403)) {
    return (
      <div className="card p-6 text-center">
        <p className="font-medium text-red-600">{t('ليست لديك صلاحية لعرض هذه الشحنة')}</p>
        <p className="text-sm text-slate-500 mt-2">{t('صلاحية `shipments.show` مطلوبة')}</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-6 text-center">
        <p className="font-medium text-red-600">{t('تعذر تحميل بيانات المعاملة')}</p>
        <p className="text-sm text-slate-500 mt-2">
          {getErrorMessage(error, t('تحقق من الشبكة ثم أعد المحاولة'))}
        </p>
      </div>
    )
  }

  if (!shipment || shouldRedirectToGeneral) return null

  const summaryRows = [
    [t('العميل'), shipment.client?.name_ar ?? shipment.client?.name_en ?? ''],
    [t('العميل الفرعي'), shipment.sub_client?.name_ar ?? shipment.sub_client?.name_en ?? ''],
    [t('البوليصة'), shipment.bl_number ?? ''],
    ...(showsHouseBl(shipment.cargo_form)
      ? [[HOUSE_BL_LABEL, shipment.secondary_bl_number ?? ''] as [string, string]]
      : []),
    [t('وسيلة الشحن'), t(SHIPMENT_MODE_LABELS[shipment.shipment_mode])],
    [t('شكل الشحنة'), t(CARGO_FORM_LABELS[shipment.cargo_form])],
    [t('منفذ الدخول'), shipment.port_of_entry?.name_ar ?? shipment.port_of_entry?.name ?? ''],
    [t('الترمنل'), shipment.terminal?.name_ar ?? shipment.terminal?.name ?? ''],
    [t('عدد الحاويات/الطرود'), String(shipment.containers_count ?? shipment.packages_count ?? '')],
    [t('الوزن الإجمالي'), shipment.gross_weight != null ? String(shipment.gross_weight) : ''],
    [t('تاريخ الوصول المتوقع'), formatShipmentDate(shipment.expected_arrival_date ?? shipment.expected_arrival_at)],
  ].filter((item) => hasText(item[1]) && item[1] !== '—')

  const extraRows = [
    [t('ميناء الشحن'), shipment.port_of_loading?.name_ar ?? shipment.port_of_loading?.name ?? ''],
    [t('المورد'), shipment.supplier?.name_ar ?? shipment.supplier?.name ?? ''],
    [t('الوكيل'), shipment.agent?.name_ar ?? shipment.agent?.name ?? ''],
    [t('الوسيط'), shipment.broker?.name_ar ?? shipment.broker?.name_en ?? shipment.broker?.name ?? ''],
    [t('الخط الملاحي'), shipment.shipping_line?.name_ar ?? shipment.shipping_line?.name ?? ''],
  ].filter((item) => hasText(item[1]))

  const saveBayan = () => {
    if (isSaving) return
    if (!bayanNumber.trim()) {
      setFormError(t('رقم البيان مطلوب'))
      return
    }
    const selectedStatusId = Number.parseInt(selectedClearanceStatusId, 10)
    if (!Number.isFinite(selectedStatusId)) {
      setFormError(t('حالة الشحنة مطلوبة'))
      return
    }
    const selectedAllowedOption = statusOptions.find((option) => option.id === selectedStatusId && option.exists)
    if (!selectedAllowedOption) {
      setFormError(t('حالة الشحنة المحددة غير متاحة في البيانات المرجعية'))
      return
    }
    setFormError(null)
    setSaveSuccess(null)
    const onSuccess = () => {
      setSaveSuccess(t('تم حفظ بيانات الإدخال وتحديث البيانات من الخادم'))
    }
    const onError = (mutationError: unknown) => {
      setFormError(getErrorMessage(mutationError, t('تعذر حفظ رقم البيان')))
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
    if (!bayanExists || !clearanceStatusExists || !bayanDocumentExists || transferring) return
    setTransferError(null)
    transferStage(
      { to_stage: 'follow_up' },
      {
        onSuccess: () => {
          setConfirmOpen(false)
          navigate('/shipments/my', { replace: true })
        },
        onError: (mutationError: unknown) => {
          setTransferError(getErrorMessage(mutationError, t('تعذر التحويل إلى خدمة العملاء')))
        },
      }
    )
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-4 animate-slide-up">
      <section className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/shipments/my" className="text-sm font-medium text-navy-700 hover:underline">
            
            {t('معاملاتي ←')}
          </Link>
          <p className="mono text-xs font-semibold text-slate-700">
            {shipment.transaction_number ?? `#${shipment.id}`}
          </p>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
          <p className="min-w-0 break-words"><span className="text-slate-500">{t('العميل:')}</span> <span className="font-medium text-slate-800">{shipment.client?.name_ar ?? shipment.client?.name_en ?? '—'}</span></p>
          <p className="min-w-0 break-all"><span className="text-slate-500">{t('البوليصة:')}</span> <span className="mono font-medium text-slate-800">{shipment.bl_number ?? '—'}</span></p>
          {showsHouseBl(shipment.cargo_form) ? (
            <p><span className="text-slate-500">{HOUSE_BL_LABEL}:</span> <span className="font-medium text-slate-800 mono">{shipment.secondary_bl_number ?? '—'}</span></p>
          ) : null}
          <p>
            <span className="text-slate-500">{t('المرحلة:')}</span>{' '}
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${stageColor.bg} ${stageColor.text}`}>
              
              {t('الإدخال')}
            </span>
          </p>
          <p><span className="text-slate-500">{t('المسؤول:')}</span> <span className="font-medium text-slate-800">{shipment.current_assignee?.name ?? '—'}</span></p>
          <p className="md:col-span-2"><span className="text-slate-500">{t('تاريخ التعيين:')}</span> <span className="font-medium text-slate-800">{formatShipmentDateTime(shipment.current_assignment_started_at)}</span></p>
        </div>
      </section>

      <ClientAttachmentsSection
        clientId={shipment.client_id}
        shipmentId={shipment.id}
        compact
        initialAttachments={shipment.client?.attachments}
      />

      <section className="card p-4">
        <div className="mb-3">
          <h2 className="text-base font-bold text-slate-800">{t('مهمة الإدخال')}</h2>
          <p className="text-xs text-slate-500">{t('حفظ البيان ثم التحويل إلى خدمة العملاء')}</p>
        </div>

        {!isAssignedToCurrentUser && (
          <p className="mb-3 rounded-md border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">
            
            {t('المعاملة ليست مخصصة لك حالياً، العرض للقراءة فقط.')}
          </p>
        )}

        <div className="grid grid-cols-1 divide-y divide-slate-100 rounded-xl border border-slate-200 lg:grid-cols-2 lg:divide-y-0 lg:divide-x lg:divide-x-reverse">
          <div className="space-y-3 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t('رقم البيان وحالة الشحنة')}</p>
            {clearanceLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-navy-700" />
            ) : canSaveBayan ? (
              <>
                <div>
                  <Label htmlFor="pilot-bayan-number">{t('رقم البيان')}</Label>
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
                  <Label htmlFor="pilot-clearance-status">{t('حالة الشحنة')}</Label>
                  <select
                    id="pilot-clearance-status"
                    className="input mt-1 w-full"
                    value={selectedClearanceStatusId}
                    onChange={(event) => setSelectedClearanceStatusId(event.target.value)}
                    disabled={isSaving || clearanceStatusesLoading}
                  >
                    <option value="">{t('اختر حالة الشحنة')}</option>
                    {statusOptions.map((option) => (
                      <option key={option.id} value={option.value} disabled={!option.exists}>
                        {t(option.label)}
                        {!option.exists ? t(' (غير متاحة في البيانات المرجعية)') : ''}
                      </option>
                    ))}
                  </select>
                  {missingRequiredStatuses.length > 0 && (
                    <p className="mt-1 text-xs text-amber-700">
                      
                      {t('تنبيه تطويري: بعض حالات الشحنة غير متاحة من API (IDs:')} {missingRequiredStatuses.join(', ')})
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
                  
                  {t('حفظ بيانات الإدخال')}
                </Button>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    {bayanExists ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : null}
                    {t('البيان:')} <span className="mono font-medium text-slate-700">{savedBayan || '—'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {clearanceStatusExists ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : null}
                    {t('الحالة:')} <span className="font-medium text-slate-700">{savedStatusOption ? t(savedStatusOption.label) : '—'}</span>
                  </span>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700">
                <span>{t('البيان:')} <span className="mono font-medium">{savedBayan || '—'}</span></span>
                <span>{t('الحالة:')} <span className="font-medium">{savedStatusOption?.label ? t(savedStatusOption.label) : '—'}</span></span>
              </div>
            )}

            {!documentTypesLoading && !documentsLoading && (
              <div className="border-t border-slate-100 pt-3">
                <EntryDocumentSlot
                  compact
                  shipmentId={shipment.id}
                  kind="bayan"
                  title={t(BAYAN_DOCUMENT_SLOT.title)}
                  description={t(BAYAN_DOCUMENT_SLOT.description)}
                  canWrite={canWriteDocuments}
                  document={bayanDocument}
                  documentTypeId={bayanDocumentTypeId}
                  typeMissing={bayanTypeMissing}
                />
              </div>
            )}
          </div>

          <div className="space-y-3 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t('التحويل إلى خدمة العملاء')}</p>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-slate-500">{t('الموظف التالي:')}</span>
              {shipment.client_follow_up_user?.name ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CircleUserRound className="h-4 w-4" />
                  {shipment.client_follow_up_user.name}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                  <TriangleAlert className="h-4 w-4" />
                  {t('غير محدد من إعدادات العميل')}
                </span>
              )}
            </div>

            {(!bayanExists || !clearanceStatusExists || (!documentsLoading && !bayanDocumentExists)) && (
              <ul className="space-y-1 text-sm text-amber-800">
                {!bayanExists && <li>• {t('يجب حفظ رقم البيان قبل التحويل.')}</li>}
                {!clearanceStatusExists && <li>• {t('يجب توفر حالة شحنة محفوظة قبل التحويل.')}</li>}
                {!documentsLoading && !bayanDocumentExists && (
                  <li>• {t('يجب إرفاق ملف البيان المبدئي قبل التحويل إلى خدمة العملاء.')}</li>
                )}
              </ul>
            )}
            {transferError && <p className="text-sm text-red-600">{transferError}</p>}
            {canTransfer ? (
              <Button
                type="button"
                className="btn-primary w-full sm:w-auto"
                disabled={
                  !bayanExists ||
                  !clearanceStatusExists ||
                  !bayanDocumentExists ||
                  documentsLoading ||
                  transferring
                }
                onClick={() => setConfirmOpen(true)}
              >
                {transferring ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                
                {t('تحويل إلى خدمة العملاء')}
              </Button>
            ) : (
              <p className="text-sm text-slate-500">{t('إجراء التحويل غير متاح حسب الصلاحيات الحالية.')}</p>
            )}
          </div>
        </div>
      </section>

      <EntryDocumentsCard
        shipmentId={shipment.id}
        canWrite={isAssignedToCurrentUser && hasPermission('documents.store')}
      />

      <ShipmentInvoicesSection shipmentId={shipment.id} compact />

      <section className="card p-4">
        <h3 className="mb-2 font-semibold text-slate-800">{t('ملخص الشحنة')}</h3>
        {summaryRows.length === 0 ? (
          <p className="text-sm text-slate-500">{t('لا توجد بيانات ملخص متاحة.')}</p>
        ) : (
          <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
            {summaryRows.map((item) => (
              <div key={item[0]}>{row(item[0], item[1])}</div>
            ))}
          </div>
        )}
        {extraRows.length > 0 && (
          <details className="mt-3 rounded-md border border-slate-200 p-2">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">{t('تفاصيل إضافية')}</summary>
            <div className="mt-2">{extraRows.map((item) => <div key={item[0]}>{row(item[0], item[1])}</div>)}</div>
          </details>
        )}
      </section>

      <section className="card p-4">
        <details open>
          <summary className="cursor-pointer font-semibold text-slate-800">{t('الحاويات')}</summary>
          <div className="mt-3">
            {shipment.cargo_form !== 'container' ? (
              <p className="text-sm text-slate-500">{t('غير منطبق على هذه الشحنة.')}</p>
            ) : containersLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
            ) : (containers ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">{t('لا توجد حاويات مسجلة')}</p>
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
                      {t(CONTAINER_STATUS_LABELS[container.current_status as keyof typeof CONTAINER_STATUS_LABELS]) ?? container.current_status}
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
          <summary className="cursor-pointer font-semibold text-slate-800">{t('سجل المعاملة')}</summary>
          <div className="mt-3">
            <Can permission="shipment-stages.index" fallback={<p className="text-sm text-slate-500">{t('لا تملك صلاحية عرض السجل.')}</p>}>
              {stageHistoryLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
              ) : !stageHistory?.length ? (
                <p className="text-sm text-slate-500">{t('لا يوجد سجل مراحل بعد')}</p>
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
                          
                          {t('المنفذ:')} {item.changed_by_user?.name ?? '—'}  {t('· المسؤول:')} {assigned?.to_user?.name ?? '—'}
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('تأكيد التحويل إلى خدمة العملاء')}</DialogTitle>
            <DialogDescription>{t('سيتم إغلاق تعديل قسم الإدخال بعد نجاح التحويل.')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-slate-700">
            <p>{t('رقم المعاملة:')} <span className="mono">{shipment.transaction_number ?? `#${shipment.id}`}</span></p>
            <p>{t('رقم البيان:')} <span className="mono font-medium">{savedBayan || '—'}</span></p>
            <p>{t('الوجهة:')} <span className="font-medium">{t('خدمة العملاء')}</span></p>
            <p>{t('الموظف التالي:')} <span className="font-medium">{shipment.client_follow_up_user?.name ?? t('غير محدد')}</span></p>
            <p className="rounded-md border border-amber-100 bg-amber-50 p-2 text-amber-800">
              
              {t('بعد التحويل لن تتمكن من تعديل بيانات الإدخال لهذه المعاملة.')}
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={transferring} onClick={() => setConfirmOpen(false)}>
              
              {t('إلغاء')}
            </Button>
            <Button type="button" className="btn-primary" disabled={transferring} onClick={submitTransfer}>
              {transferring ? <Loader2 className="h-4 w-4 animate-spin" /> : t('تأكيد التحويل')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
