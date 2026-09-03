import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, FileText, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { getErrorMessage } from '@/lib/axios'
import axios from 'axios'
import {
  CLIENT_INVOICE_PERMISSIONS,
  getClientInvoiceStatusLabel,
  getClientInvoiceStatusVariant,
} from '../constants/clientInvoice.constants'
import { CLIENT_INVOICE_SOURCE_LABELS } from '../constants/finance.constants'
import { useClientInvoice } from '../hooks/useClientInvoices'
import { formatFinancePartyName, formatInvoiceDate, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { CollectInvoiceDialog } from './CollectInvoiceDialog'
import { ViewClientInvoiceButton } from './ViewClientInvoiceButton'
import type { ClientInvoiceSource } from '../types/clientInvoice.type'

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2 text-sm last:border-0">
      <span className="flex-shrink-0 text-slate-500">{label}</span>
      <span className="font-medium text-slate-800">{value ?? '—'}</span>
    </div>
  )
}

export function ClientInvoiceDetailPage() {
  const { id } = useParams()
  const invoiceId = id ? Number.parseInt(id, 10) : 0
  const { data: invoice, isLoading, isError, error, refetch } = useClientInvoice(invoiceId)
  const [collectOpen, setCollectOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isError || !invoice) {
    const isForbidden = axios.isAxiosError(error) && error.response?.status === 403
    return (
      <div className="p-8 text-center text-slate-500">
        <p className={isForbidden ? 'font-medium text-amber-800' : ''}>
          {isForbidden ? 'ليس لديك صلاحية لعرض هذه الفاتورة' : 'الفاتورة غير موجودة'}
        </p>
        {error && !isForbidden ? (
          <p className="mt-2 text-sm">{getErrorMessage(error, 'تعذر تحميل الفاتورة')}</p>
        ) : null}
        <button type="button" className="btn-secondary mt-4" onClick={() => refetch()}>
          إعادة المحاولة
        </button>
      </div>
    )
  }

  const canCollect = invoice.status === 'issued' || invoice.status === 'partially_paid'
  const sourceLabel =
    CLIENT_INVOICE_SOURCE_LABELS[invoice.source as ClientInvoiceSource] ?? invoice.source ?? '—'

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
            <Link to="/finance/invoices" className="hover:text-navy-700">
              فواتير العملاء
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>تفاصيل الفاتورة</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-xl font-bold text-slate-800" dir="ltr">
              {invoice.invoice_number}
            </h1>
            <StatusBadge
              variant={getClientInvoiceStatusVariant(invoice.status)}
              label={getClientInvoiceStatusLabel(invoice.status)}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link to="/finance/invoices" className="btn-secondary btn-sm">
            العودة للقائمة
          </Link>
          <ViewClientInvoiceButton invoice={invoice} />
          <Can permission={CLIENT_INVOICE_PERMISSIONS.collect}>
            {canCollect ? (
              <button type="button" className="btn-primary btn-sm" onClick={() => setCollectOpen(true)}>
                تحصيل
              </button>
            ) : null}
          </Can>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="card space-y-3 p-6">
          <h2 className="font-semibold text-slate-800">بيانات الفاتورة</h2>
          <DetailRow label="العميل" value={formatFinancePartyName(invoice.client)} />
          <DetailRow label="المصدر" value={sourceLabel} />
          <DetailRow label="تاريخ الإصدار" value={formatInvoiceDate(invoice.issue_date)} />
          <DetailRow label="تاريخ الاستحقاق" value={formatInvoiceDate(invoice.due_date)} />
          {invoice.shipment_id ? (
            <DetailRow
              label="الشحنة"
              value={
                <Link to={`/shipments/${invoice.shipment_id}`} className="text-navy-700 hover:underline">
                  #{invoice.shipment_id}
                </Link>
              }
            />
          ) : null}
          {invoice.transport_order_id ? (
            <DetailRow
              label="أمر النقل"
              value={
                <Link
                  to={`/finance/transport-invoices/${invoice.transport_order_id}`}
                  className="text-navy-700 hover:underline"
                >
                  #{invoice.transport_order_id}
                </Link>
              }
            />
          ) : null}
          {invoice.notes ? <DetailRow label="ملاحظات" value={invoice.notes} /> : null}
        </div>

        <div className="card space-y-3 p-6">
          <h2 className="font-semibold text-slate-800">المبالغ</h2>
          <DetailRow
            label="خدمات"
            value={formatInvoiceMoney(invoice.subtotal_service, invoice.currency_code)}
          />
          <DetailRow
            label="مصاريف مستردة"
            value={formatInvoiceMoney(invoice.subtotal_reimbursement, invoice.currency_code)}
          />
          <DetailRow label="قبل الضريبة" value={formatInvoiceMoney(invoice.subtotal, invoice.currency_code)} />
          <DetailRow label="الضريبة" value={formatInvoiceMoney(invoice.tax_amount, invoice.currency_code)} />
          <DetailRow label="الإجمالي" value={formatInvoiceMoney(invoice.total, invoice.currency_code)} />
          <DetailRow
            label="دفعات مقدمة مطبقة"
            value={formatInvoiceMoney(invoice.advance_applied_amount, invoice.currency_code)}
          />
          <DetailRow label="المحصل" value={formatInvoiceMoney(invoice.paid_amount, invoice.currency_code)} />
          <DetailRow
            label="المتبقي"
            value={formatInvoiceMoney(invoice.remaining_amount, invoice.currency_code)}
          />
        </div>
      </div>

      <div className="table-container">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-6 py-3">
          <FileText className="h-4 w-4 text-navy-700" />
          <h2 className="font-semibold text-slate-800">بنود الفاتورة</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead>
              <tr className="table-header">
                <th className="table-cell">البند</th>
                <th className="table-cell">النوع</th>
                <th className="table-cell">المبلغ</th>
                <th className="table-cell">الضريبة</th>
              </tr>
            </thead>
            <tbody>
              {(invoice.lines ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="table-cell py-8 text-center text-slate-500">
                    لا توجد بنود ظاهرة — يحدّدها النظام عند الإصدار
                  </td>
                </tr>
              ) : (
                invoice.lines?.map((line) => (
                  <tr key={line.id} className="table-row">
                    <td className="table-cell">{line.name_ar || line.name_en || '—'}</td>
                    <td className="table-cell">
                      {line.line_type === 'service'
                        ? 'خدمة'
                        : line.line_type === 'reimbursement'
                          ? 'مصروف مسترد'
                          : (line.line_type ?? '—')}
                    </td>
                    <td className="table-cell">
                      {formatInvoiceMoney(line.amount, invoice.currency_code)}
                    </td>
                    <td className="table-cell">
                      {formatInvoiceMoney(line.tax_amount, invoice.currency_code)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CollectInvoiceDialog invoice={invoice} open={collectOpen} onOpenChange={setCollectOpen} />
    </div>
  )
}
