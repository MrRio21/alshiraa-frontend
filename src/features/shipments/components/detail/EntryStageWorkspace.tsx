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
import { ShipmentDocumentsTab } from '../workflow/ShipmentDocumentsTab'
import {
  useCreateShipmentClearance,
  useShipmentAssignmentHistory,
  useShipmentClearance,
  useShipmentStageHistory,
  useTransferShipmentStage,
  useUpdateShipmentClearance,
} from '../../hooks/useClearanceWorkflow'
import type { Shipment } from '../../types/shipment.type'
import { STAGE_LABELS } from '../../utils/shipmentLabels'
import { isCurrentShipmentAssignee } from '../../utils/shipmentWorkflow'
import { ShipmentMasterDataTab } from './ShipmentMasterDataTab'
import { DetailRow } from './DetailRow'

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

  useEffect(() => {
    setBayanNumber(savedBayan)
  }, [savedBayan])

  const saveBayan = () => {
    const value = bayanNumber
    if (!value.trim()) {
      setFormError('رقم البيان مطلوب.')
      return
    }

    setFormError(null)
    setSaveSuccess(null)
    const onSuccess = () => setSaveSuccess('تم حفظ رقم البيان. تم تحديث بيانات الشحنة من الخادم.')
    const onError = (error: unknown) => setFormError(getErrorMessage(error, 'تعذر حفظ رقم البيان.'))

    if (clearance) {
      update({ bayan_number: value }, { onSuccess, onError })
    } else {
      create({ bayan_number: value }, { onSuccess, onError })
    }
  }

  const submitTransfer = () => {
    if (!bayanExists || transferring) return
    setTransferError(null)
    transfer(
      { to_stage: 'follow_up' },
      {
        onSuccess: () => setConfirmOpen(false),
        onError: (error: unknown) =>
          setTransferError(getErrorMessage(error, 'تعذر التحويل إلى خدمة العملاء.')),
      }
    )
  }

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h2 className="text-lg font-bold text-slate-800">قسم الإدخال</h2>
        <p className="mt-1 text-sm text-slate-500">
          مراجعة بيانات التشغيل وإدخال رقم البيان قبل التحويل إلى خدمة العملاء.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <DetailRow label="المرحلة الحالية" value={STAGE_LABELS.entry} />
          <DetailRow label="الموظف المعيّن" value={shipment.current_assignee?.name ?? '—'} />
          <DetailRow
            label="موظف خدمة العملاء التالي"
            value={shipment.client_follow_up_user?.name ?? '— غير معيّن من العميل'}
          />
        </div>
        {assignmentHistory?.[0] && (
          <p className="mt-3 text-xs text-slate-500">
            آخر تعيين: {assignmentHistory[0].to_user?.name ?? '—'} ·{' '}
            {assignmentHistory[0].assignment_type}
          </p>
        )}
        {!isAssignedToCurrentUser && (
          <p className="mt-4 rounded-md border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">
            هذه المعاملة معيّنة لموظف إدخال آخر
          </p>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-base font-semibold text-slate-800">ملخص الشحنة — للقراءة فقط</h3>
        <ShipmentMasterDataTab shipment={shipment} />
      </section>

      <section className="space-y-3">
        <h3 className="text-base font-semibold text-slate-800">الحاويات — للقراءة فقط</h3>
        <Can permission="containers.index" fallback={<p className="text-sm text-slate-500">لا تملك صلاحية عرض الحاويات.</p>}>
          <ShipmentContainersTab
            shipmentId={shipment.id}
            applicable={shipment.cargo_form === 'container'}
            readOnly
          />
        </Can>
      </section>

      <section className="space-y-3">
        <h3 className="text-base font-semibold text-slate-800">المستندات — للقراءة فقط</h3>
        <Can permission="documents.index" fallback={<p className="text-sm text-slate-500">لا تملك صلاحية عرض المستندات.</p>}>
          <ShipmentDocumentsTab shipmentId={shipment.id} readOnly />
        </Can>
      </section>

      <section className="card max-w-3xl space-y-4 p-6">
        <div>
          <h3 className="font-semibold text-slate-800">رقم البيان</h3>
          <p className="text-sm text-slate-500">يُحفظ كما تم إدخاله دون تنسيق أو إضافة أصفار.</p>
        </div>
        {clearanceLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
        ) : (
          <>
            <div>
              <Label htmlFor="entry-bayan-number">رقم البيان</Label>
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
                  {savedBayan || 'لم يتم الحفظ بعد'}
                </p>
              )}
            </div>
            <DetailRow label="رقم البيان المحفوظ" value={savedBayan || 'لم يتم الحفظ بعد'} />
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            {saveSuccess && <p className="text-sm text-emerald-700">{saveSuccess}</p>}
            {canSave ? (
              <Button type="button" className="btn-primary" disabled={isSaving} onClick={saveBayan}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                حفظ رقم البيان
              </Button>
            ) : null}
          </>
        )}
      </section>

      <section className="card max-w-3xl space-y-4 p-6">
        <div>
          <h3 className="font-semibold text-slate-800">إكمال مرحلة الإدخال</h3>
          <p className="text-sm text-slate-500">القسم التالي: خدمة العملاء</p>
        </div>
        <DetailRow label="رقم البيان المحفوظ" value={savedBayan || '—'} />
        {!bayanExists && (
          <p className="rounded-md border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">
            يجب حفظ رقم البيان قبل التحويل إلى خدمة العملاء.
          </p>
        )}
        {transferError && <p className="text-sm text-red-600">{transferError}</p>}
        {canTransfer ? (
          <Button
            type="button"
            className="btn-primary"
            disabled={!bayanExists || transferring}
            onClick={() => setConfirmOpen(true)}
          >
            <Send className="h-4 w-4" />
            تحويل إلى خدمة العملاء
          </Button>
        ) : null}
      </section>

      <section className="card p-6">
        <h3 className="mb-3 font-semibold text-slate-800">سجل التحويل</h3>
        <Can permission="shipment-stages.index" fallback={<p className="text-sm text-slate-500">لا تملك صلاحية عرض سجل المراحل.</p>}>
          {historyLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          ) : !history?.length ? (
            <p className="text-sm text-slate-500">لا يوجد سجل تحويل بعد.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {history.map((item) => (
                <li key={item.id} className="rounded-md border border-slate-100 p-3 text-slate-600">
                  {item.from_stage ?? '—'} ← {item.to_stage} · {item.changed_by_user?.name ?? '—'}
                </li>
              ))}
            </ul>
          )}
        </Can>
      </section>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تأكيد التحويل إلى خدمة العملاء</DialogTitle>
            <DialogDescription>لن تتغير المرحلة محلياً إلا بعد نجاح استجابة الخادم.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-slate-700">
            <p>رقم البيان: <span className="font-mono font-medium">{savedBayan}</span></p>
            <p>الوجهة: <span className="font-medium">خدمة العملاء</span></p>
            <p className="rounded-md border border-amber-100 bg-amber-50 p-3 text-amber-800">
              بعد التحويل ستُغلق إجراءات الإدخال لهذه الشحنة.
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
