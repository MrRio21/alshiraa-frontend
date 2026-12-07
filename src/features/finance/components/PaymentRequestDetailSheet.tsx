import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatShipmentDateTime } from '@/features/transport/utils/shipmentTableConstants'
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
import { t } from '@/i18n/t'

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
  const chargeLabel = chargeTypeDisplay(request)
  const invoiceType = invoiceTypeDisplay(request)
  const badgeVariant =
    request.status === 'pending'
      ? 'warning'
      : request.status === 'cancelled'
        ? 'danger'
        : 'success'

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full max-w-md overflow-y-auto p-6">
        <SheetHeader>
          <SheetTitle>{chargeLabel ?? t('طلب السداد')}</SheetTitle>
        </SheetHeader>

        <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">{t('المبلغ')}</p>
              <p className="mt-1 text-2xl font-bold text-navy-800">
                {amountDisplay(request) ?? '—'}
              </p>
            </div>
            <StatusBadge variant={badgeVariant} label={statusLabel} />
          </div>
        </div>

        <div className="mt-4">
          <DetailRow label={t('رقم المعاملة')} value={transactionNumberDisplay(request)} />
          <DetailRow label={t('العميل')} value={clientDisplayName(request)} />
          <DetailRow label={t('رقم البوليصة')} value={blNumberDisplay(request)} />
          <DetailRow label="H B/L" value={secondaryBlNumberDisplay(request)} />
          <DetailRow label={t('القسم المصدر')} value={sourceDepartmentDisplay(request)} />
          <DetailRow label={t('رفع بواسطة')} value={uploadedByDisplay(request)} />
          {invoiceType && invoiceType !== chargeLabel ? (
            <DetailRow label={t('نوع الفاتورة')} value={invoiceType} />
          ) : null}
          <DetailRow label={t('رقم الفاتورة')} value={invoiceNumberDisplay(request)} />
          <DetailRow label={t('الجهة المصدرة')} value={issuerDisplay(request)} />
          <DetailRow label={t('طالب السداد')} value={requestedByDisplay(request)} />
          <DetailRow
            label={t('تاريخ الطلب')}
            value={request.requested_at ? formatShipmentDateTime(request.requested_at) : null}
          />
          <DetailRow label={t('ملاحظات')} value={request.notes?.trim() || null} />
        </div>

        <div className="mt-5 space-y-3">
          <p className="text-sm text-slate-500">{t('الفاتورة')}</p>
          <ViewInvoiceButton request={request} />
          {pending && canMarkPaid && onMarkPaid && (
            <button
              type="button"
              className="btn-primary w-full"
              onClick={() => onMarkPaid(request)}
            >
              {t('سداد')}
            </button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
