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
import { useAuthStore } from '@/store/authStore'
import { toast } from 'sonner'
import { todayIsoDate } from '../constants/finance.constants'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { useIssueCombinedInvoice } from '../hooks/useIssueClientInvoice'
import { clientInvoiceService } from '../api/clientInvoiceService'
import { authorizedDownloadError, openBlobInNewTab } from '../utils/authorizedDownload'
import type { ClientInvoice } from '../types/clientInvoice.type'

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
  const [printing, setPrinting] = useState(false)
  const { mutate, isPending } = useIssueCombinedInvoice()
  const busy = isPending || printing

  useEffect(() => {
    if (!open) return
    setIssueDate(todayIsoDate())
    setDueDate('')
    setApplyAdvances(true)
    setIncludeClearance(defaultIncludeClearance)
    setIncludeTransport(defaultIncludeTransport)
    setIncludeYard(defaultIncludeYard)
    setPrintAfter(true)
    setNotes('')
  }, [open, defaultIncludeClearance, defaultIncludeTransport, defaultIncludeYard])

  const close = () => {
    if (busy) return
    onOpenChange(false)
  }

  const confirm = () => {
    if (!shipmentId) return
    if (!includeClearance && !includeTransport && !includeYard) return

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
          transport_order_id: includeTransport && transportOrderId ? transportOrderId : undefined,
          yard_exit_id: includeYard && yardExitId ? yardExitId : undefined,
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
              toast.error(authorizedDownloadError(err, 'تم الإصدار لكن تعذر فتح ملف الفاتورة'))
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
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>إصدار فاتورة مجمّعة</DialogTitle>
          <DialogDescription>
            فاتورة واحدة واحدة تغطي التخليص و/أو النقل و/أو الساحة لهذه الشحنة، ثم طباعتها كملف PDF واحد.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1 text-sm">
          <div className="space-y-1 rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">الشحنة</span>
              <span className="font-medium" dir="ltr">
                {contextLabel || '—'}
              </span>
            </div>
            {clientLabel ? (
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">العميل</span>
                <span className="font-medium text-slate-800">{clientLabel}</span>
              </div>
            ) : null}
          </div>

          <div className="space-y-2 rounded-md border border-slate-100 px-3 py-2">
            <p className="text-xs font-medium text-slate-600">المصادر المضمّنة</p>
            <label className="flex items-center gap-2 text-slate-700">
              <input
                type="checkbox"
                checked={includeClearance}
                onChange={(e) => setIncludeClearance(e.target.checked)}
              />
              تخليص
            </label>
            <label className="flex items-center gap-2 text-slate-700">
              <input
                type="checkbox"
                checked={includeTransport}
                onChange={(e) => setIncludeTransport(e.target.checked)}
              />
              نقل
            </label>
            <label className="flex items-center gap-2 text-slate-700">
              <input
                type="checkbox"
                checked={includeYard}
                onChange={(e) => setIncludeYard(e.target.checked)}
              />
              ساحة
            </label>
          </div>

          <div>
            <Label htmlFor="combined-issue-date">تاريخ الإصدار</Label>
            <input
              id="combined-issue-date"
              type="date"
              className="input mt-1 w-full"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="combined-due-date">تاريخ الاستحقاق</Label>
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
            تطبيق الدفعات المقدمة المتاحة
          </label>

          {canPrint ? (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={printAfter}
                onChange={(e) => setPrintAfter(e.target.checked)}
              />
              فتح PDF الفاتورة بعد الإصدار
            </label>
          ) : null}

          <div>
            <Label htmlFor="combined-notes">ملاحظات</Label>
            <textarea
              id="combined-notes"
              className="input mt-1 min-h-[80px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اختياري"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={close}>
            إلغاء
          </Button>
          <Button
            type="button"
            className="btn-primary"
            disabled={
              busy ||
              !shipmentId ||
              (!includeClearance && !includeTransport && !includeYard)
            }
            onClick={confirm}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            تأكيد الإصدار
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
