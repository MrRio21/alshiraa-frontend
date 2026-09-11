import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatShipmentDateTime } from '@/features/shipments/utils/shipmentTableConstants'
import { ViewInvoiceButton } from './ViewInvoiceButton'
import { paymentRequestStatusLabel } from '../utils/paymentRequestLabels'
import {
  amountDisplay,
  chargeTypeDisplay,
  clientDisplayName,
  invoiceNumberDisplay,
  invoiceTypeDisplay,
  issuerDisplay,
  blNumberDisplay,
  secondaryBlNumberDisplay,
  requestedByDisplay,
  sourceDepartmentDisplay,
  uploadedByDisplay,
  transactionNumberDisplay,
} from '../utils/paymentRequestDisplay'
import type { PaymentRequest } from '../types/paymentRequest.type'

interface PaymentRequestDetailSheetProps {
  request: PaymentRequest | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onMarkPaid?: (request: PaymentRequest) => void
  canMarkPaid?: boolean
}

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 py-2.5 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="min-w-0 break-words text-sm font-medium text-slate-800">{value}</span>
    </div>
  )
}

export function PaymentRequestDetailSheet({
  request,
  open,
  onOpenChange,
  onMarkPaid,
  canMarkPaid,
}: PaymentRequestDetailSheetProps) {
  if (!request) return null

  const statusLabel = paymentRequestStatusLabel(request.status)
  const pending = request.status === 'pending'

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full max-w-md overflow-y-auto p-6" dir="rtl">
        <SheetHeader>
          <SheetTitle>طلب السداد</SheetTitle>
        </SheetHeader>

        <div className="mt-4">
          <StatusBadge variant={pending ? 'warning' : 'success'} label={statusLabel} />
        </div>

        <div className="mt-4">
          <DetailRow label="رقم المعاملة" value={transactionNumberDisplay(request)} />
          <DetailRow label="العميل" value={clientDisplayName(request)} />
          <DetailRow label="رقم البوليصة" value={blNumberDisplay(request)} />
          <DetailRow label="H B/L" value={secondaryBlNumberDisplay(request)} />
          <DetailRow label="نوع الفاتورة" value={invoiceTypeDisplay(request)} />
          <DetailRow label="القسم المصدر" value={sourceDepartmentDisplay(request)} />
          <DetailRow label="رفع بواسطة" value={uploadedByDisplay(request)} />
          <DetailRow label="نوع الرسم" value={chargeTypeDisplay(request)} />
          <DetailRow label="المبلغ" value={amountDisplay(request)} />
          <DetailRow label="رقم الفاتورة" value={invoiceNumberDisplay(request)} />
          <DetailRow label="الجهة المصدرة" value={issuerDisplay(request)} />
          <DetailRow label="طالب السداد" value={requestedByDisplay(request)} />
          <DetailRow
            label="تاريخ الطلب"
            value={request.requested_at ? formatShipmentDateTime(request.requested_at) : null}
          />
          <DetailRow label="حالة الطلب" value={statusLabel} />
          <DetailRow label="ملاحظات" value={request.notes?.trim() || null} />
        </div>

        <div className="mt-5 space-y-3">
          <p className="text-sm text-slate-500">الفاتورة</p>
          <ViewInvoiceButton request={request} />
          {pending && canMarkPaid && onMarkPaid && (
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => onMarkPaid(request)}
            >
              تعليم كمسدد
            </button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
