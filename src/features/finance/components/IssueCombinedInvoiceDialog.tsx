import { useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/store/authStore'
import { toast } from 'sonner'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { todayIsoDate } from '../constants/finance.constants'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { useIssueCombinedInvoice } from '../hooks/useIssueClientInvoice'
import { useShipmentInvoiceBoard } from '../hooks/useClientInvoices'
import { clientInvoiceService } from '../api/clientInvoiceService'
import { authorizedDownloadError, openBlobInNewTab } from '../utils/authorizedDownload'
import {
  contractFloor,
  feeInputIsValid,
  feeIsBelowFloor,
  formatFeeDefault,
  parseFeeAmount,
} from '../utils/invoiceFeeReview'
import { summarizeBoardCard } from '../utils/shipmentInvoiceBoard'
import type { ClientInvoice } from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

interface Props {
  shipmentId: number | null
  contextLabel: string
  clientLabel?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onIssued?: (invoice: ClientInvoice) => void
  defaultIncludeClearance?: boolean
  defaultIncludeTransport?: boolean
  defaultIncludeYard?: boolean
  transportOrderId?: number | null
  yardExitId?: number | null
  needsClearanceServiceAmount?: boolean
  clearanceContractMinimum?: number
  clearanceDefaultAmount?: number
  transportContractMinimum?: number
  transportDefaultAmount?: number
}

export function IssueCombinedInvoiceDialog({
  shipmentId,
  contextLabel,
  clientLabel,
  open,
  onOpenChange,
  onIssued,
  defaultIncludeClearance = true,
  defaultIncludeTransport = true,
  defaultIncludeYard = false,
  transportOrderId = null,
  yardExitId = null,
  needsClearanceServiceAmount = true,
  clearanceContractMinimum,
  clearanceDefaultAmount,
  transportContractMinimum,
  transportDefaultAmount,
}: Props) {
  const canPrint = useAuthStore((s) => s.hasPermission(CLIENT_INVOICE_PERMISSIONS.print))
  const [issueDate, setIssueDate] = useState(todayIsoDate)
  const [dueDate, setDueDate] = useState('')
  const [applyAdvances, setApplyAdvances] = useState(true)
  const [includeClearance, setIncludeClearance] = useState(true)
  const [includeTransport, setIncludeTransport] = useState(true)
  const [includeYard, setIncludeYard] = useState(false)
  const [printAfter, setPrintAfter] = useState(true)
  const [notes, setNotes] = useState('')
  const [clearanceServiceAmount, setClearanceServiceAmount] = useState('')
  const [transportServiceAmount, setTransportServiceAmount] = useState('')
  const [printing, setPrinting] = useState(false)
  const { mutate, isPending } = useIssueCombinedInvoice()
  const busy = isPending || printing

  const { data: boardData } = useShipmentInvoiceBoard(
    { shipment_id: shipmentId ?? undefined, status: 'ready_to_issue', per_page: 1 },
    open && shipmentId != null
  )
  const boardSummary = useMemo(() => {
    const card = getPaginatedItems(boardData)[0]
    return card ? summarizeBoardCard(card) : null
  }, [boardData])

  const clearanceFloor = contractFloor(
    clearanceContractMinimum ?? boardSummary?.clearanceContractMinimum
  )
  const transportFloor = contractFloor(
    transportContractMinimum ?? boardSummary?.transportContractMinimum
  )
  const clearancePrefill = formatFeeDefault(
    clearanceDefaultAmount ?? boardSummary?.clearanceDefaultAmount ?? clearanceFloor
  )
  const transportPrefill = formatFeeDefault(
    transportDefaultAmount ?? boardSummary?.transportDefaultAmount ?? transportFloor
  )
  const includeClearanceResolved = boardSummary?.includeClearance ?? defaultIncludeClearance
  const includeTransportResolved = boardSummary?.includeTransport ?? defaultIncludeTransport
  const includeYardResolved = boardSummary?.includeYard ?? defaultIncludeYard
  const transportOrderResolved = transportOrderId ?? boardSummary?.transportOrderId ?? null
  const yardExitResolved = yardExitId ?? boardSummary?.yardExitId ?? null

  useEffect(() => {
    if (!open) return
    setIssueDate(todayIsoDate())
    setDueDate('')
    setApplyAdvances(true)
    setIncludeClearance(includeClearanceResolved)
    setIncludeTransport(includeTransportResolved)
    setIncludeYard(includeYardResolved)
    setPrintAfter(true)
    setNotes('')
    setClearanceServiceAmount(clearancePrefill)
    setTransportServiceAmount(transportPrefill)
  }, [
    open,
    includeClearanceResolved,
    includeTransportResolved,
    includeYardResolved,
    clearancePrefill,
    transportPrefill,
  ])

  const close = () => {
    if (busy) return
    onOpenChange(false)
  }

  const clearanceValid = feeInputIsValid(
    clearanceServiceAmount,
    clearanceFloor,
    includeClearance && needsClearanceServiceAmount
  )
  const transportValid = feeInputIsValid(
    transportServiceAmount,
    transportFloor,
    includeTransport
  )

  const confirm = () => {
    if (!shipmentId) return
    if (!includeClearance && !includeTransport && !includeYard) return

    if (includeClearance && needsClearanceServiceAmount) {
      const amountNum = parseFeeAmount(clearanceServiceAmount)
      if (amountNum == null || amountNum <= 0) {
        toast.error(t('أدخل مبلغ رسوم التخليص'))
        return
      }
      if (feeIsBelowFloor(clearanceServiceAmount, clearanceFloor)) {
        toast.error(t('لا يمكن أن يكون المبلغ أقل من حد العقد'))
        return
      }
    }

    if (includeTransport) {
      const amountNum = parseFeeAmount(transportServiceAmount)
      if (amountNum == null || amountNum <= 0) {
        toast.error(t('أدخل مبلغ رسوم النقل'))
        return
      }
      if (feeIsBelowFloor(transportServiceAmount, transportFloor)) {
        toast.error(t('لا يمكن أن يكون المبلغ أقل من حد العقد'))
        return
      }
    }

    const clearanceNum = parseFeeAmount(clearanceServiceAmount)
    const transportNum = parseFeeAmount(transportServiceAmount)

    mutate(
      {
        shipmentId,
        payload: {
          issue_date: issueDate || undefined,
          due_date: dueDate || undefined,
          apply_advances: applyAdvances,
          include_clearance: includeClearance,
          include_transport: includeTransport,
          include_yard: includeYard,
          transport_order_id:
            includeTransport && transportOrderResolved ? transportOrderResolved : undefined,
          yard_exit_id: includeYard && yardExitResolved ? yardExitResolved : undefined,
          clearance_service_amount:
            includeClearance && clearanceNum != null && clearanceNum > 0
              ? clearanceNum
              : undefined,
          transport_service_amount:
            includeTransport && transportNum != null && transportNum > 0
              ? transportNum
              : undefined,
          notes: notes.trim() || undefined,
        },
      },
      {
        onSuccess: async (invoice) => {
          onIssued?.(invoice)
          if (printAfter && canPrint) {
            setPrinting(true)
            try {
              const blob = await clientInvoiceService.print(invoice.id)
              openBlobInNewTab(blob)
            } catch (err) {
              toast.error(authorizedDownloadError(err, t('تم الإصدار لكن تعذر فتح ملف الفاتورة')))
            } finally {
              setPrinting(false)
              onOpenChange(false)
            }
            return
          }
          onOpenChange(false)
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('مراجعة الرسوم والإصدار')}</DialogTitle>
          <DialogDescription>
            {t('راجع رسوم الشحنة والنقل. يمكن الزيادة عن العقد وليس النقصان.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1 text-sm">
          <div className="space-y-1 rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{t('الشحنة')}</span>
              <span className="font-medium" dir="ltr">
                {contextLabel || '—'}
              </span>
            </div>
            {clientLabel ? (
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('العميل')}</span>
                <span className="font-medium text-slate-800">{clientLabel}</span>
              </div>
            ) : null}
          </div>

          {includeClearance ? (
            <FeeField
              id="combined-clearance-amount"
              label={t('رسوم الشحنة')}
              value={clearanceServiceAmount}
              onChange={setClearanceServiceAmount}
              floor={clearanceFloor}
              testId="combined-clearance-amount"
            />
          ) : null}

          {includeTransport ? (
            <FeeField
              id="combined-transport-amount"
              label={t('رسوم الرحلات')}
              value={transportServiceAmount}
              onChange={setTransportServiceAmount}
              floor={transportFloor}
              testId="combined-transport-amount"
            />
          ) : null}

          <div>
            <Label htmlFor="combined-issue-date">{t('تاريخ الإصدار')}</Label>
            <input
              id="combined-issue-date"
              type="date"
              className="input mt-1 w-full"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="combined-due-date">{t('تاريخ الاستحقاق')}</Label>
            <input
              id="combined-due-date"
              type="date"
              className="input mt-1 w-full"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={applyAdvances}
              onChange={(e) => setApplyAdvances(e.target.checked)}
            />
            {t('تطبيق الدفعات المقدمة المتاحة')}
          </label>

          {canPrint ? (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={printAfter}
                onChange={(e) => setPrintAfter(e.target.checked)}
              />
              {t('فتح PDF الفاتورة بعد الإصدار')}
            </label>
          ) : null}

          <div>
            <Label htmlFor="combined-notes">{t('ملاحظات')}</Label>
            <textarea
              id="combined-notes"
              className="input mt-1 min-h-[80px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('اختياري')}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={close}>
            {t('إلغاء')}
          </Button>
          <Button
            type="button"
            className="btn-primary"
            disabled={
              busy ||
              !shipmentId ||
              (!includeClearance && !includeTransport && !includeYard) ||
              !clearanceValid ||
              !transportValid
            }
            onClick={confirm}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('تأكيد الإصدار')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function FeeField({
  id,
  label,
  value,
  onChange,
  floor,
  testId,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  floor: number
  testId: string
}) {
  const below = feeIsBelowFloor(value, floor)
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        className="input mt-1 w-full"
        dir="ltr"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        data-testid={testId}
      />
      <p className={`mt-1 text-xs ${below ? 'text-red-600' : 'text-slate-500'}`}>
        {floor > 0
          ? `${t('الحد الأدنى للعقد')}: ${floor.toFixed(2)}`
          : t('لا يوجد سعر في العقد — أدخل المبلغ')}
      </p>
    </div>
  )
}
