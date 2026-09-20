import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, FileText, Loader2, Printer, Wallet } from 'lucide-react'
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
import { clientInvoiceService } from '../api/clientInvoiceService'
import { authorizedDownloadError, openBlobInNewTab } from '../utils/authorizedDownload'
import { formatFinancePartyName, formatInvoiceDate, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { CollectInvoiceDialog } from './CollectInvoiceDialog'
import { PayBrokerCommissionDialog } from './PayBrokerCommissionDialog'
import { ViewClientInvoiceButton } from './ViewClientInvoiceButton'
import { ClientAttachmentsSection } from '@/features/clients/components/ClientAttachmentsSection'
import type { ClientInvoicePayment, ClientInvoiceSource } from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2 text-sm last:border-0">
      <span className="flex-shrink-0 text-slate-500">{label}</span>
      <span className="font-medium text-slate-800">{value ?? '—'}</span>
    </div>
  )
}

function accountLabel(payment: ClientInvoicePayment): string {
  const account = payment.account
  if (!account) return '—'
  const name = account.name_ar || account.name_en || ''
  return account.code ? `${account.code}${name ? ` — ${name}` : ''}` : name || '—'
}

export function ClientInvoiceDetailPage() {
  const { id } = useParams()
  const invoiceId = id ? Number.parseInt(id, 10) : 0
  const { data: invoice, isLoading, isError, error, refetch } = useClientInvoice(invoiceId)
  const [collectOpen, setCollectOpen] = useState(false)
  const [payCommissionOpen, setPayCommissionOpen] = useState(false)
  const [printingPaymentId, setPrintingPaymentId] = useState<number | null>(null)
  const [paymentPrintError, setPaymentPrintError] = useState<string | null>(null)

  const printPaymentReceipt = async (payment: ClientInvoicePayment) => {
    if (!invoice) return
    setPrintingPaymentId(payment.id)
    setPaymentPrintError(null)
    try {
      const blob = await clientInvoiceService.printPayment(invoice.id, payment.id)
      openBlobInNewTab(blob)
    } catch (err) {
      setPaymentPrintError(authorizedDownloadError(err, t('تعذر طباعة إيصال التحصيل')))
    } finally {
      setPrintingPaymentId(null)
    }
  }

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
          {isForbidden ? t('ليس لديك صلاحية لعرض هذه الفاتورة') : t('الفاتورة غير موجودة')}
        </p>
        {error && !isForbidden ? (
          <p className="mt-2 text-sm">{getErrorMessage(error, t('تعذر تحميل الفاتورة'))}</p>
        ) : null}
        <button type="button" className="btn-secondary mt-4" onClick={() => refetch()}>
          
          {t('إعادة المحاولة')}
        </button>
      </div>
    )
  }

  const canCollect = invoice.status === 'issued' || invoice.status === 'partially_paid'
  const commissionRemaining = Number(invoice.broker_commission_remaining_amount ?? 0)
  const sourceLabel =
    t(CLIENT_INVOICE_SOURCE_LABELS[invoice.source as ClientInvoiceSource]) ?? invoice.source ?? '—'
  const payments = invoice.payments ?? []

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
            <Link to="/finance/invoices" className="hover:text-navy-700">
              
              {t('سجل الفواتير')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تفاصيل الفاتورة')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="break-all font-mono text-xl font-bold text-slate-800" dir="ltr">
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
            
            {t('العودة للقائمة')}
          </Link>
          <ViewClientInvoiceButton invoice={invoice} />
          <Can permission={CLIENT_INVOICE_PERMISSIONS.collect}>
            {canCollect ? (
              <button type="button" className="btn-primary btn-sm" onClick={() => setCollectOpen(true)}>
                {t('تحصيل')}
              </button>
            ) : null}
            {commissionRemaining > 0 ? (
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => setPayCommissionOpen(true)}
              >
                {t('سداد العمولة')}
              </button>
            ) : null}
          </Can>
        </div>
      </div>

      <ClientAttachmentsSection
        clientId={invoice.client_id}
        shipmentId={invoice.shipment_id ?? undefined}
        compact
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="card space-y-3 p-6">
          <h2 className="font-semibold text-slate-800">{t('بيانات الفاتورة')}</h2>
          <DetailRow label={t('العميل')} value={formatFinancePartyName(invoice.client)} />
          {invoice.shipment?.sub_client_id || invoice.shipment?.sub_client ? (
            <DetailRow
              label={t('العميل الفرعي')}
              value={formatFinancePartyName(invoice.shipment.sub_client)}
            />
          ) : null}
          <DetailRow label={t('المصدر')} value={sourceLabel} />
          <DetailRow label={t('تاريخ الإصدار')} value={formatInvoiceDate(invoice.issue_date)} />
          <DetailRow label={t('تاريخ الاستحقاق')} value={formatInvoiceDate(invoice.due_date)} />
          {invoice.shipment_id ? (
            <DetailRow
              label={t('الشحنة')}
              value={
                <Link to={`/shipments/${invoice.shipment_id}`} className="text-navy-700 hover:underline">
                  #{invoice.shipment_id}
                </Link>
              }
            />
          ) : null}
          {invoice.transport_order_id ? (
            <DetailRow
              label={t('أمر النقل')}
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
          {invoice.notes ? <DetailRow label={t('ملاحظات')} value={invoice.notes} /> : null}
        </div>

        <div className="card space-y-3 p-6">
          <h2 className="font-semibold text-slate-800">{t('المبالغ')}</h2>
          <DetailRow
            label={t('خدمات')}
            value={formatInvoiceMoney(invoice.subtotal_service, invoice.currency_code)}
          />
          {invoice.broker_commission_amount != null &&
          Number(invoice.broker_commission_amount) > 0 ? (
            <>
              <DetailRow
                label={
                  invoice.broker_commission_percentage != null
                    ? `${t('عمولة الوسيط')} (${Number(invoice.broker_commission_percentage)}%)`
                    : t('عمولة الوسيط')
                }
                value={formatInvoiceMoney(invoice.broker_commission_amount, invoice.currency_code)}
              />
              <DetailRow
                label={t('المتبقي من العمولة')}
                value={formatInvoiceMoney(
                  invoice.broker_commission_remaining_amount,
                  invoice.currency_code
                )}
              />
            </>
          ) : null}
          <DetailRow
            label={t('مصاريف مستردة')}
            value={formatInvoiceMoney(invoice.subtotal_reimbursement, invoice.currency_code)}
          />
          <DetailRow label={t('قبل الضريبة')} value={formatInvoiceMoney(invoice.subtotal, invoice.currency_code)} />
          <DetailRow label={t('الضريبة')} value={formatInvoiceMoney(invoice.tax_amount, invoice.currency_code)} />
          <DetailRow label={t('الإجمالي')} value={formatInvoiceMoney(invoice.total, invoice.currency_code)} />
          <DetailRow
            label={t('دفعات مقدمة مطبقة')}
            value={formatInvoiceMoney(invoice.advance_applied_amount, invoice.currency_code)}
          />
          <DetailRow label={t('المحصل')} value={formatInvoiceMoney(invoice.paid_amount, invoice.currency_code)} />
          <DetailRow
            label={t('المتبقي')}
            value={formatInvoiceMoney(invoice.remaining_amount, invoice.currency_code)}
          />
        </div>
      </div>

      <div className="table-container">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-6 py-3">
          <FileText className="h-4 w-4 text-navy-700" />
          <h2 className="font-semibold text-slate-800">{t('بنود الفاتورة')}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('البند')}</th>
                <th className="table-cell">{t('النوع')}</th>
                <th className="table-cell">{t('المبلغ')}</th>
                <th className="table-cell">{t('الضريبة')}</th>
              </tr>
            </thead>
            <tbody>
              {(invoice.lines ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="table-cell py-8 text-center text-slate-500">
                    
                    {t('لا توجد بنود ظاهرة — يحدّدها النظام عند الإصدار')}
                  </td>
                </tr>
              ) : (
                invoice.lines?.map((line) => (
                  <tr key={line.id} className="table-row">
                    <td className="table-cell">{line.name_ar || line.name_en || '—'}</td>
                    <td className="table-cell">
                      {line.line_type === 'service'
                        ? t('خدمة')
                        : line.line_type === 'reimbursement'
                          ? t('مصروف مسترد')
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

      <div className="table-container">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-6 py-3">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-navy-700" />
            <h2 className="font-semibold text-slate-800">{t('التحصيلات')}</h2>
            <span className="text-xs text-slate-500">({payments.length})</span>
          </div>
          {paymentPrintError ? (
            <span className="text-xs text-red-600">{paymentPrintError}</span>
          ) : null}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('المبلغ')}</th>
                <th className="table-cell">{t('التاريخ')}</th>
                <th className="table-cell">{t('الحساب')}</th>
                <th className="table-cell">{t('بواسطة')}</th>
                <th className="table-cell">{t('ملاحظات')}</th>
                <th className="table-cell">{t('إجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-cell py-8 text-center text-slate-500">
                    
                    {t('لا توجد تحصيلات مسجّلة على هذه الفاتورة')}
                  </td>
                </tr>
              ) : (
                payments.map((payment) => {
                  const busy = printingPaymentId === payment.id
                  return (
                    <tr key={payment.id} className="table-row">
                      <td className="table-cell font-medium">
                        {formatInvoiceMoney(payment.amount, invoice.currency_code)}
                      </td>
                      <td className="table-cell">{formatInvoiceDate(payment.paid_at)}</td>
                      <td className="table-cell text-sm">{accountLabel(payment)}</td>
                      <td className="table-cell text-sm">
                        {payment.created_by_user?.name ?? '—'}
                      </td>
                      <td className="table-cell text-sm text-slate-600">
                        {payment.notes?.trim() || '—'}
                      </td>
                      <td className="table-cell">
                        <Can permission={CLIENT_INVOICE_PERMISSIONS.print}>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            disabled={busy || printingPaymentId != null}
                            onClick={() => printPaymentReceipt(payment)}
                          >
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Printer className="h-3.5 w-3.5" />
                            )}
                            
                            {t('طباعة إيصال')}
                          </button>
                        </Can>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CollectInvoiceDialog
        invoice={invoice}
        open={collectOpen}
        onOpenChange={setCollectOpen}
        onCollected={() => refetch()}
      />
      <PayBrokerCommissionDialog
        invoice={invoice}
        open={payCommissionOpen}
        onOpenChange={setPayCommissionOpen}
        onPaid={() => refetch()}
      />
    </div>
  )
}
