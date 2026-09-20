import { useEffect, useState } from 'react'
import { Loader2, Save, Send } from 'lucide-react'
import { Can } from '@/components/shared/Can'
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
import { getErrorMessage } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { ShipmentContainersTab } from '../ShipmentContainersTab'
import { EntryDocumentsCard } from './EntryDocumentsCard'
import { ShipmentInvoicesSection } from '../invoices/ShipmentInvoicesSection'
import {
  useCreateShipmentClearance,
  useShipmentAssignmentHistory,
  useShipmentClearance,
  useShipmentDocuments,
  useShipmentStageHistory,
  useTransferShipmentStage,
  useUpdateShipmentClearance,
} from '../../hooks/useClearanceWorkflow'
import type { Shipment } from '../../types/shipment.type'
import { STAGE_LABELS } from '../../utils/shipmentLabels'
import { isCurrentShipmentAssignee } from '../../utils/shipmentWorkflow'
import { ENTRY_DOCUMENT_SLOTS, findEntryDocument, findEntryDocumentType } from '../../utils/entryDocuments'
import { useDocumentTypes } from '@/features/document-types/hooks/useDocumentTypes'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { EntryDocumentSlot } from './EntryDocumentSlot'
import { ShipmentMasterDataTab } from './ShipmentMasterDataTab'
import {
  DetailCollapse,
  DetailField,
  DetailFieldGrid,
  DetailNotice,
  DetailPanel,
} from './DetailLayout'
import { t } from '@/i18n/t'

const BAYAN_DOCUMENT_SLOT = ENTRY_DOCUMENT_SLOTS.find((slot) => slot.kind === 'bayan')!

interface EntryStageWorkspaceProps {
  shipment: Shipment
}

export function EntryStageWorkspace({ shipment }: EntryStageWorkspaceProps) {
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [bayanNumber, setBayanNumber] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)
  const [transferError, setTransferError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const { data: clearance, isLoading: clearanceLoading } = useShipmentClearance(shipment.id)
  const { data: history, isLoading: historyLoading } = useShipmentStageHistory(shipment.id)
  const { data: assignmentHistory } = useShipmentAssignmentHistory(shipment.id)
  const { data: documentsData, isLoading: documentsLoading } = useShipmentDocuments(shipment.id)
  const { data: documentTypesData, isLoading: documentTypesLoading } = useDocumentTypes({
    per_page: 100,
    status: 'active',
  })
  const { mutate: create, isPending: creating } = useCreateShipmentClearance(shipment.id)
  const { mutate: update, isPending: updating } = useUpdateShipmentClearance(shipment.id)
  const { mutate: transfer, isPending: transferring } = useTransferShipmentStage(shipment.id)

  const savedBayan = clearance?.bayan_number ?? shipment.bayan_number ?? ''
  const isAssignedToCurrentUser = isCurrentShipmentAssignee(shipment, user)
  const canSave = isAssignedToCurrentUser &&
    hasPermission(clearance ? 'shipment-clearances.update' : 'shipment-clearances.store')
  const canTransfer = isAssignedToCurrentUser && hasPermission('shipment-stages.transfer')
  const isSaving = creating || updating
  const bayanExists = Boolean(savedBayan.trim())
  const shipmentDocuments = getPaginatedItems(documentsData)
  const documentTypes = getPaginatedItems(documentTypesData)
  const bayanDocument = findEntryDocument(shipmentDocuments, 'bayan')
  const bayanDocumentExists = Boolean(bayanDocument)
  const bayanCatalogType = findEntryDocumentType(documentTypes, 'bayan')
  const bayanDocumentTypeId = bayanDocument?.document_type_id ?? bayanCatalogType?.id ?? null
  const bayanTypeMissing = !bayanCatalogType && !bayanDocument?.document_type_id
  const canWriteDocuments = isAssignedToCurrentUser && hasPermission('documents.store')

  useEffect(() => {
    setBayanNumber(savedBayan)
  }, [savedBayan])

  const saveBayan = () => {
    const value = bayanNumber
    if (!value.trim()) {
      setFormError(t('رقم البيان مطلوب.'))
      return
    }

    setFormError(null)
    setSaveSuccess(null)
    const onSuccess = () => setSaveSuccess(t('تم حفظ رقم البيان. تم تحديث بيانات الشحنة من الخادم.'))
    const onError = (error: unknown) => setFormError(getErrorMessage(error, t('تعذر حفظ رقم البيان.')))

    if (clearance) {
      update({ bayan_number: value }, { onSuccess, onError })
    } else {
      create({ bayan_number: value }, { onSuccess, onError })
    }
  }

  const submitTransfer = () => {
    if (!bayanExists || !bayanDocumentExists || transferring) return
    setTransferError(null)
    transfer(
      { to_stage: 'follow_up' },
      {
        onSuccess: () => setConfirmOpen(false),
        onError: (error: unknown) =>
          setTransferError(getErrorMessage(error, t('تعذر التحويل إلى خدمة العملاء.'))),
      }
    )
  }

  return (
    <div className="space-y-4">
      <DetailPanel
        title={t('قسم الإدخال')}
        description={t('مراجعة بيانات التشغيل وإدخال رقم البيان قبل التحويل إلى خدمة العملاء.')}
        tone="accent"
      >
        <DetailFieldGrid cols={3}>
          <DetailField label={t('المرحلة الحالية')} value={t(STAGE_LABELS.entry)} />
          <DetailField label={t('الموظف المعيّن')} value={shipment.current_assignee?.name ?? '—'} />
          <DetailField
            label={t('موظف خدمة العملاء التالي')}
            value={shipment.client_follow_up_user?.name ?? t('— غير معيّن من العميل')}
          />
        </DetailFieldGrid>
        {assignmentHistory?.[0] ? (
          <p className="mt-3 text-xs text-slate-500">
            
            {t('آخر تعيين:')} {assignmentHistory[0].to_user?.name ?? '—'} ·{' '}
            {assignmentHistory[0].assignment_type}
          </p>
        ) : null}
        {!isAssignedToCurrentUser ? (
          <div className="mt-3">
            <DetailNotice>{t('هذه المعاملة معيّنة لموظف إدخال آخر')}</DetailNotice>
          </div>
        ) : null}
      </DetailPanel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DetailPanel
          title={t('رقم البيان')}
          description={t('يُحفظ كما تم إدخاله دون تنسيق أو إضافة أصفار.')}
          tone="accent"
        >
          {clearanceLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
          ) : (
            <div className="space-y-3">
              <div>
                <Label htmlFor="entry-bayan-number">{t('رقم البيان')}</Label>
                {canSave ? (
                  <input
                    id="entry-bayan-number"
                    className="input mt-1 w-full"
                    value={bayanNumber}
                    onChange={(event) => setBayanNumber(event.target.value)}
                    disabled={isSaving}
                    dir="ltr"
                  />
                ) : (
                  <p id="entry-bayan-number" className="mt-1 font-mono text-sm text-slate-800">
                    {savedBayan || t('لم يتم الحفظ بعد')}
                  </p>
                )}
              </div>
              <DetailField
                label={t('رقم البيان المحفوظ')}
                value={savedBayan || t('لم يتم الحفظ بعد')}
                mono
              />
              {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
              {saveSuccess ? <p className="text-sm text-emerald-700">{saveSuccess}</p> : null}
              {canSave ? (
                <Button type="button" className="btn-primary w-full sm:w-auto" disabled={isSaving} onClick={saveBayan}>
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  
                  {t('حفظ رقم البيان')}
                </Button>
              ) : null}
              <div className="border-t border-slate-100 pt-3">
                {documentTypesLoading || documentsLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                ) : (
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
                )}
              </div>
            </div>
          )}
        </DetailPanel>

        <DetailPanel
          title={t('إكمال مرحلة الإدخال')}
          description={t('القسم التالي: خدمة العملاء')}
        >
          <div className="space-y-3">
            <DetailField label={t('رقم البيان المحفوظ')} value={savedBayan || '—'} mono />
            {!bayanExists ? (
              <DetailNotice>{t('يجب حفظ رقم البيان قبل التحويل إلى خدمة العملاء.')}</DetailNotice>
            ) : null}
            {!documentsLoading && !bayanDocumentExists ? (
              <DetailNotice>{t('يجب إرفاق ملف البيان المبدئي قبل التحويل إلى خدمة العملاء.')}</DetailNotice>
            ) : null}
            {transferError ? <p className="text-sm text-red-600">{transferError}</p> : null}
            {canTransfer ? (
              <Button
                type="button"
                className="btn-primary w-full sm:w-auto"
                disabled={!bayanExists || !bayanDocumentExists || documentsLoading || transferring}
                onClick={() => setConfirmOpen(true)}
              >
                <Send className="h-4 w-4" />
                
                {t('تحويل إلى خدمة العملاء')}
              </Button>
            ) : null}
          </div>
        </DetailPanel>
      </div>

      <EntryDocumentsCard
        shipmentId={shipment.id}
        canWrite={isAssignedToCurrentUser && hasPermission('documents.store')}
      />

      <ShipmentInvoicesSection shipmentId={shipment.id} compact />

      <DetailCollapse
        title={t('ملخص الشحنة — للقراءة فقط')}
        description={t('نفس بيانات التبويب «بيانات الشحنة» للرجوع السريع أثناء الإدخال')}
        defaultOpen={false}
      >
        <ShipmentMasterDataTab shipment={shipment} />
      </DetailCollapse>

      <DetailCollapse
        title={t('الحاويات — للقراءة فقط')}
        description={t('جدول الحاويات كما في تبويب الحاويات والمستندات')}
        defaultOpen={false}
      >
        <Can
          permission="containers.index"
          fallback={<p className="text-sm text-slate-500">{t('لا تملك صلاحية عرض الحاويات.')}</p>}
        >
          <ShipmentContainersTab
            shipmentId={shipment.id}
            applicable={shipment.cargo_form === 'container'}
            readOnly
          />
        </Can>
      </DetailCollapse>

      <DetailCollapse title={t('سجل التحويل')} defaultOpen={false}>
        <Can
          permission="shipment-stages.index"
          fallback={<p className="text-sm text-slate-500">{t('لا تملك صلاحية عرض سجل المراحل.')}</p>}
        >
          {historyLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          ) : !history?.length ? (
            <p className="text-sm text-slate-500">{t('لا يوجد سجل تحويل بعد.')}</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5 text-slate-600"
                >
                  {item.from_stage ?? '—'} ← {item.to_stage} · {item.changed_by_user?.name ?? '—'}
                </li>
              ))}
            </ul>
          )}
        </Can>
      </DetailCollapse>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('تأكيد التحويل إلى خدمة العملاء')}</DialogTitle>
            <DialogDescription>{t('لن تتغير المرحلة محلياً إلا بعد نجاح استجابة الخادم.')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-slate-700">
            <p>
              
              {t('رقم البيان:')} <span className="font-mono font-medium">{savedBayan}</span>
            </p>
            <p>
              
              {t('الوجهة:')} <span className="font-medium">{t('خدمة العملاء')}</span>
            </p>
            <DetailNotice>
              
              {t('بعد التحويل ستُغلق إجراءات الإدخال لهذه الشحنة.')}
            </DetailNotice>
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
