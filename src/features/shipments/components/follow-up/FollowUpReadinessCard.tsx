import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Can } from '@/components/shared/Can'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useTransferShipmentStage, useTransportReadiness } from '../../hooks/useClearanceWorkflow'
import type { Shipment } from '../../types/shipment.type'
import {
  getRequirementLabel,
  normalizeReadinessItems,
} from '../../utils/clearanceWorkflowLabels'
import { getPaymentResponsibilityLabel } from '../../utils/paymentResponsibility'
import { FOLLOW_UP_STAGE_TRANSFER_PERMISSION } from '../../utils/followUpWorkspace'

interface FollowUpReadinessCardProps {
  shipment: Shipment
  canTransfer: boolean
}

function detailValue(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'مكتمل' : 'ناقص'
  if (Array.isArray(value)) return value.join('، ')
  if (value == null) return '—'
  return String(value)
}

export function FollowUpReadinessCard({ shipment, canTransfer }: FollowUpReadinessCardProps) {
  const navigate = useNavigate()
  const { data, isLoading } = useTransportReadiness(shipment.id)
  const { mutate: transfer, isPending } = useTransferShipmentStage(shipment.id, {
    getSuccessMessage: () => 'تم إنهاء المتابعة والتحويل إلى النقل',
  })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [transferError, setTransferError] = useState<string | null>(null)

  const ready = Boolean(data?.ready ?? data?.is_ready_for_transport)
  const missing = normalizeReadinessItems(data?.missing_requirements)
  const met = normalizeReadinessItems(data?.met_requirements)
  const showTransfer = canTransfer && ready && shipment.current_stage === 'follow_up'

  const submitTransfer = () => {
    setTransferError(null)
    transfer(
      { to_stage: 'transport' },
      {
        onSuccess: () => {
          setConfirmOpen(false)
          navigate('/shipments/my?tab=transport')
        },
        onError: (error) => {
          const fields = getValidationErrors(error)
          const missingCodes = fields?.missing_requirements
          if (missingCodes?.length) {
            setTransferError(`متطلبات ناقصة: ${missingCodes.map(getRequirementLabel).join('، ')}`)
            return
          }
          setTransferError(getErrorMessage(error, 'فشل التحويل إلى النقل'))
        },
      }
    )
  }

  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-semibold text-slate-800">جاهزية التحويل إلى النقل</h2>
        <p className="text-xs text-slate-500">النتيجة من Backend فقط. التحويل يدوي ولا يُنشئ أمر نقل أو رحلة.</p>
      </div>

      {isLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      ) : (
        <>
          <div
            className={`rounded-md p-3 font-semibold ${
              ready ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'
            }`}
          >
            {ready ? 'جاهزة للتحويل إلى النقل' : 'غير جاهزة للتحويل إلى النقل'}
          </div>

          {met.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-medium text-emerald-800">شروط مكتملة</p>
              <ul className="space-y-1 text-sm text-emerald-700">
                {met.map((item) => (
                  <li key={item.code}>✓ {item.message}</li>
                ))}
              </ul>
            </div>
          )}

          {missing.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-medium text-red-800">شروط ناقصة</p>
              <ul className="space-y-1 text-sm text-red-700">
                {missing.map((item) => (
                  <li key={item.code}>✗ {item.message}</li>
                ))}
              </ul>
            </div>
          )}

          {data?.details && (
            <ul className="space-y-1 text-sm text-slate-600">
              {Object.entries(data.details)
                .filter(([key]) => key !== 'category')
                .map(([key, value]) => (
                  <li key={key}>
                    {getRequirementLabel(key)}: {detailValue(value)}
                  </li>
                ))}
            </ul>
          )}
        </>
      )}

      {showTransfer && (
        <Can permission={FOLLOW_UP_STAGE_TRANSFER_PERMISSION}>
          <Button type="button" className="btn-primary" onClick={() => setConfirmOpen(true)}>
            <Truck className="h-4 w-4" />
            إنهاء المتابعة والتحويل إلى النقل
          </Button>
        </Can>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تأكيد التحويل إلى النقل</DialogTitle>
            <DialogDescription>
              التحويل يدوي حسب جاهزية Backend، ولا يُنشئ أمر نقل أو رحلة تلقائياً.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-slate-700">
            <p>
              رقم المعاملة: <span className="mono font-medium">{shipment.transaction_number}</span>
            </p>
            <p>العميل: {shipment.client?.name_ar ?? shipment.client?.name_en ?? '—'}</p>
            <p>مسؤولية السداد: {getPaymentResponsibilityLabel(shipment)}</p>
            <p>حالة الجاهزية: {ready ? 'جاهزة' : 'غير جاهزة'}</p>
            <p className="rounded-md border border-amber-100 bg-amber-50 p-2 text-amber-800">
              بعد النجاح ستُغلق المعاملة من قائمة النشطة وتنتقل إلى تبويب «في النقل».
            </p>
          </div>
          {transferError && (
            <p className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">{transferError}</p>
          )}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={isPending} onClick={() => setConfirmOpen(false)}>
              إلغاء
            </Button>
            <Button type="button" className="btn-primary" disabled={isPending} onClick={submitTransfer}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'تأكيد التحويل'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
