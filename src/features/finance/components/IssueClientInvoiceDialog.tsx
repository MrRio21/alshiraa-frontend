import { useEffect, useState } from 'react'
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
import { toast } from 'sonner'
import { useAuthStore } from '@/store/authStore'
import { todayIsoDate } from '../constants/finance.constants'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import {
  useIssueClearanceInvoice,
  useIssueYardInvoice,
} from '../hooks/useIssueClientInvoice'
import { clientInvoiceService } from '../api/clientInvoiceService'
import { authorizedDownloadError, openBlobInNewTab } from '../utils/authorizedDownload'
import {
  clearancePricingSourceLabel,
  formatInvoiceMoney,
} from '../utils/clientInvoiceDisplay'
import type {
  ClearanceReadyToIssueItem,
  ClientInvoice,
} from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

interface Props {
  kind: 'clearance' | 'yard'
  shipmentId?: number
  yardExitId?: number
  contextLabel: string
  clientLabel?: string
  /** Show/require clearance service amount when backend flags needs_clearance_service_amount. */
  needsClearanceServiceAmount?: boolean
  /** Draft from ready-to-issue endpoint — shown as pricing preview. */
  readyDraft?: ClearanceReadyToIssueItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onIssued?: (invoice: ClientInvoice) => void
}

export function IssueClientInvoiceDialog({
  kind,
  shipmentId,
  yardExitId,
  contextLabel,
  clientLabel,
  needsClearanceServiceAmount = false,
  readyDraft = null,
  open,
  onOpenChange,
  onIssued,
}: Props) {
  const canPrint = useAuthStore((s) => s.hasPermission(CLIENT_INVOICE_PERMISSIONS.print))
  const [issueDate, setIssueDate] = useState(() => todayIsoDate())
  const [dueDate, setDueDate] = useState('')
  const [applyAdvances, setApplyAdvances] = useState(true)
  const [printAfter, setPrintAfter] = useState(true)
  const [notes, setNotes] = useState('')
  const [clearanceServiceAmount, setClearanceServiceAmount] = useState('')
  const [printing, setPrinting] = useState(false)
  const clearance = useIssueClearanceInvoice()
  const yard = useIssueYardInvoice()
  const isPending = kind === 'clearance' ? clearance.isPending : yard.isPending
  const busy = isPending || printing

  useEffect(() => {
    if (!open) return
    setIssueDate(todayIsoDate())
    setDueDate('')
    setApplyAdvances(true)
    setPrintAfter(true)
    setNotes('')
    setClearanceServiceAmount('')
  }, [open])

  const close = () => {
    if (busy) return
    onOpenChange(false)
  }

  const afterIssue = async (invoice: ClientInvoice) => {
    onIssued?.(invoice)
    if (printAfter && canPrint) {
      setPrinting(true)
      try {
        // View only — does not mark exported; invoice stays in unexported queue if not opted in.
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
  }

  const confirm = () => {
    const amountNum = Number(clearanceServiceAmount)
    if (
      kind === 'clearance' &&
      needsClearanceServiceAmount &&
      (!Number.isFinite(amountNum) || amountNum < 0)
    ) {
      toast.error(t('أدخل مبلغ رسوم التخليص'))
      return
    }

    const payload = {
      issue_date: issueDate || undefined,
      due_date: dueDate || undefined,
      apply_advances: applyAdvances,
      notes: notes.trim() || undefined,
      clearance_service_amount:
        kind === 'clearance' && clearanceServiceAmount.trim() !== '' && Number.isFinite(amountNum)
          ? amountNum
          : undefined,
    }

    if (kind === 'clearance') {
      if (!shipmentId) return
      clearance.mutate({ shipmentId, payload }, { onSuccess: afterIssue })
      return
    }
    if (!yardExitId) return
    yard.mutate({ yardExitId, payload }, { onSuccess: afterIssue })
  }

  const title = kind === 'clearance' ? t('تأكيد إصدار فاتورة التخليص؟') : t('تأكيد إصدار فاتورة الساحة؟')
  const canSubmit = kind === 'clearance' ? Boolean(shipmentId) : Boolean(yardExitId)

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            
            {t('هذا إجراء مالي. بنود الفاتورة والضريبة يحددها النظام عند الإصدار، وليست محسوبة من الواجهة.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1 text-sm">
          <div className="space-y-1 rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{kind === 'clearance' ? t('الشحنة') : t('سجل الخروج')}</span>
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

          {kind === 'clearance' && readyDraft ? (
            <div className="space-y-1 rounded-md border border-navy-100 bg-navy-50/40 px-3 py-2 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('رسوم الخدمة')}</span>
                <span className="font-medium" dir="ltr">
                  {formatInvoiceMoney(
                    readyDraft.pricing?.resolved_service_amount ?? readyDraft.subtotal_service,
                    readyDraft.currency_code
                  )}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('مصدر الرسوم')}</span>
                <span className="font-medium">
                  {clearancePricingSourceLabel(readyDraft.pricing?.resolved_source)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('مستردات')}</span>
                <span className="font-medium" dir="ltr">
                  {formatInvoiceMoney(
                    readyDraft.subtotal_reimbursement,
                    readyDraft.currency_code
                  )}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('ضريبة')}</span>
                <span className="font-medium" dir="ltr">
                  {formatInvoiceMoney(readyDraft.tax_amount, readyDraft.currency_code)}
                </span>
              </div>
              <div className="flex justify-between gap-3 border-t border-navy-100 pt-1">
                <span className="text-slate-600">{t('الإجمالي المتوقع')}</span>
                <span className="font-semibold" dir="ltr">
                  {formatInvoiceMoney(readyDraft.total, readyDraft.currency_code)}
                </span>
              </div>
            </div>
          ) : null}

          <div>
            <Label htmlFor="issue-invoice-date">{t('تاريخ الإصدار')}</Label>
            <input
              id="issue-invoice-date"
              type="date"
              className="input mt-1 w-full"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="issue-invoice-due">{t('تاريخ الاستحقاق')}</Label>
            <input
              id="issue-invoice-due"
              type="date"
              className="input mt-1 w-full"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          {kind === 'clearance' && needsClearanceServiceAmount ? (
            <div>
              <Label htmlFor="clearance-service-amount">{t('مبلغ رسوم التخليص')}</Label>
              <input
                id="clearance-service-amount"
                type="number"
                min={0}
                step="0.01"
                className="input mt-1 w-full"
                dir="ltr"
                value={clearanceServiceAmount}
                onChange={(e) => setClearanceServiceAmount(e.target.value)}
                placeholder={t('مطلوب — لا يوجد سعر عقد')}
              />
            </div>
          ) : null}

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
              
              {t('فتح PDF الفاتورة بعد الإصدار (بدون تصدير)')}
            </label>
          ) : null}

          <div>
            <Label htmlFor="issue-invoice-notes">{t('ملاحظات')}</Label>
            <textarea
              id="issue-invoice-notes"
              className="input mt-1 min-h-[80px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('اختياري — يُرسل كما هو إلى النظام')}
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
            disabled={busy || !canSubmit}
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
