import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { formatAmount } from '../shared/formatAmount'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, ChevronDown, FileMinus, FilePlus, HandCoins, Loader2, Pencil, Printer, ReceiptText, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { localizedName } from '@/i18n/locale'
import { useAuthStore } from '@/store/authStore'

import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { YARD_INVOICES_CANCEL_RELEASED } from '../../constants/permissions'
import { INVOICE_SIDES, type InvoiceSide } from '../../constants/invoiceSides'
import { SHIPMENT_SERVICES_INDEX } from '../../constants/permissions'
import { RECEIPT_SIDES } from '../../constants/documentSides'
import { RowActionsMenu } from '@/components/shared/RowActionsMenu'
import { useAddClientInvoiceNote, useCancelClientInvoice, useClientInvoice, useUpdateClientInvoiceDueDate } from '../../hooks/useClientInvoices'
import type { ClientInvoice, ClientInvoiceLine, ClientInvoiceNoteType } from '../../types/clientInvoice.type'
import { fieldErrors, fromCents, today } from '../expenses/expenseFormUtils'
import { NoteLinesTable } from './NoteLinesTable'
import { draftNoteLines, lineErrors, type NoteLineRow } from './noteLines'
import { printClientInvoice, printClientInvoiceNote, printClientReceipt } from '../vouchers/printPdf'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge, type DocStatusTone } from '../shared/DocStatusBadge'

const LINE_TYPES: Record<ClientInvoiceLine['type'], { label: () => string; tone: string }> = {
  trip: { label: () => t('رحلة'), tone: 'bg-sky-50 text-sky-700' },
  service: { label: () => t('خدمة'), tone: 'bg-violet-50 text-violet-700' },
  yard_storage: { label: () => t('تخزين'), tone: 'bg-sky-50 text-sky-700' },
  yard_service: { label: () => t('خدمة'), tone: 'bg-violet-50 text-violet-700' },
  yard_extra: { label: () => t('رسوم إضافية'), tone: 'bg-amber-50 text-amber-700' },
}

const PAYMENT_BADGE: Record<'unpaid' | 'partial' | 'paid', { tone: DocStatusTone; label: () => string }> = {
  unpaid: { tone: 'pending', label: () => t('غير محصّلة') },
  partial: { tone: 'done', label: () => t('محصّلة جزئياً') },
  paid: { tone: 'active', label: () => t('محصّلة') },
}

/** Plain names anyone understands; the formal name underneath. */
const NOTE_TYPE_META: Record<ClientInvoiceNoteType, { label: string; formal: string; hint: string }> = {
  reduction: { get label() { return t('إشعار تخفيض') }, get formal() { return t('إشعار دائن') }, get hint() { return t('يقلل قيمة الفاتورة: خصم، مرتجع، أو خطأ في السعر') } },
  addition: { get label() { return t('إشعار إضافة') }, get formal() { return t('إشعار مدين') }, get hint() { return t('يزيد قيمة الفاتورة: فرق سعر أو بند لم يُدرج') } },
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-800">{children}</dd>
    </div>
  )
}

/** One client invoice: its lines, notes, printing, a reduction / addition note and cancelling. */
export function ClientInvoiceDetailPage({ side = 'transport' }: { side?: InvoiceSide }) {
  const params = useParams()
  const id = Number(params.invoiceId)
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: invoice, isLoading } = useClientInvoice(id, side)
  const [noteType, setNoteType] = useState<ClientInvoiceNoteType | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)

  if (isLoading || !invoice) {
    return (
      <TransportListPageLayout>
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      </TransportListPageLayout>
    )
  }

  const { path, title, ...can } = INVOICE_SIDES[side]
  const yards = side === 'yards'
  // paid as it was issued, never postponed; owed again only if its receipt was cancelled
  const yardCash = yards && invoice.is_cash
  const cancelled = invoice.status === 'cancelled'
  const opening = invoice.is_opening === true
  const notes = invoice.invoice_notes ?? []
  const collected = Number(invoice.collected_amount ?? 0) > 0

  const lines = invoice.lines ?? []
  const receipts = invoice.receipts ?? []
  const hasAllowance = lines.some((line) => line.driver && Number(line.driver_allowance) > 0)
  const net = Number(invoice.balance_total ?? 0)
  const collectedAmount = Number(invoice.collected_amount ?? 0)
  const collectedPercent = net > 0 ? Math.min(100, Math.round((collectedAmount / net) * 100)) : 0
  // each side collects on its own receipts
  const receiptSide = RECEIPT_SIDES[side]
  const canCollect = !cancelled && Number(invoice.remaining_amount ?? 0) > 0 && hasPermission(receiptSide.store)
  const canPrintReceipts = !yards || hasPermission(receiptSide.index)
  const canEdit = !cancelled && !yardCash && hasPermission(can.editDetails)
  const canNote = !cancelled && !opening && hasPermission(can.notes)
  const canCancel = !cancelled && !opening && hasPermission(can.cancel)
  const menuItem = 'flex w-full items-center gap-2 px-3 py-2 text-start text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
            <ReceiptText className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <Link to={path} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-navy-700">
              <ArrowRight className="h-3.5 w-3.5 ltr:rotate-180" />
              {title}
            </Link>
            <h1 className="flex flex-wrap items-center gap-2">
              <span className={cn('font-mono text-xl font-bold', cancelled ? 'text-slate-400 line-through' : 'text-slate-900')}>{invoice.number}</span>
              <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغاة') : t('مصدرة')} />
              {!cancelled && invoice.payment_status ? (
                <DocStatusBadge tone={PAYMENT_BADGE[invoice.payment_status].tone} label={PAYMENT_BADGE[invoice.payment_status].label()} />
              ) : null}
              {opening ? <DocStatusBadge tone="pending" label={t('رصيد افتتاحي')} /> : null}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canCollect ? (
            <Button onClick={() => navigate(`${receiptSide.path}/new?client_id=${invoice.client?.id ?? ''}&invoice_id=${invoice.id}${yards ? `&yard_id=${invoice.yard?.id ?? ''}` : ''}`)}>
              <HandCoins className="ms-1 h-4 w-4" />
              {t('تحصيل')}
            </Button>
          ) : null}
          {!opening ? (
            <Button variant="outline" onClick={() => void printClientInvoice(invoice.id, side)}>
              <Printer className="ms-1 h-4 w-4" />
              {t('طباعة الفاتورة')}
            </Button>
          ) : null}
          {canEdit || canNote || canCancel ? (
            <RowActionsMenu
              label={t('إجراءات')}
              triggerClassName="h-9 border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              trigger={<>{t('إجراءات')}<ChevronDown className="h-4 w-4" aria-hidden /></>}
            >
              {(close) => (
                <>
                  {canEdit ? (
                    <button type="button" className={menuItem} onClick={() => { close(); setDetailsOpen(true) }}>
                      <Pencil className="h-4 w-4 text-slate-400" />
                      {t('تعديل البيانات')}
                    </button>
                  ) : null}
                  {canNote ? (
                    <>
                      <button type="button" className={menuItem} onClick={() => { close(); setNoteType('reduction') }}>
                        <FileMinus className="h-4 w-4 text-amber-600" />
                        {NOTE_TYPE_META.reduction.label}
                      </button>
                      {!yardCash ? (
                        <button type="button" className={menuItem} onClick={() => { close(); setNoteType('addition') }}>
                          <FilePlus className="h-4 w-4 text-sky-600" />
                          {NOTE_TYPE_META.addition.label}
                        </button>
                      ) : null}
                    </>
                  ) : null}
                  {canCancel ? (
                    <button
                      type="button"
                      className={cn(menuItem, 'border-t border-slate-100 text-red-600 hover:bg-red-50')}
                      onClick={() => { close(); setCancelOpen(true) }}
                      disabled={collected}
                      title={!collected ? undefined : yards ? t('على الفاتورة سند قبض؛ ألغِ السند أولاً ثم ألغِ الفاتورة') : t('على الفاتورة تحصيل؛ أصدر إشعار تخفيض بدلاً من الإلغاء')}
                    >
                      <XCircle className="h-4 w-4" />
                      {t('إلغاء الفاتورة')}
                    </button>
                  ) : null}
                </>
              )}
            </RowActionsMenu>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        {/* The summary first on small screens, beside the lines on wide ones. */}
        <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 xl:sticky xl:top-4 xl:order-2">
          <div>
            <p className="text-xs text-slate-500">{t('العميل')}</p>
            <p className="font-semibold text-slate-800">{invoice.client ? localizedName(invoice.client) : '—'}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4 xl:grid-cols-2">
            {yards ? <Info label={t('الساحة')}>{invoice.yard ? localizedName(invoice.yard) : '—'}</Info> : <Info label={t('الشحنة')}>
              {invoice.shipment && hasPermission(SHIPMENT_SERVICES_INDEX) ? (
                <Link to={`/accounting/shipments/${invoice.shipment.id}`} className="font-mono text-navy-700 hover:underline">
                  {invoice.shipment.transaction_number}
                </Link>
              ) : (
                <span className="font-mono">{invoice.shipment?.transaction_number ?? '—'}</span>
              )}
            </Info>}
            <Info label={t('أصدرها')}>{invoice.created_by ?? '—'}</Info>
            <Info label={t('تاريخ الفاتورة')}><span className="tabular-nums">{formatDate(invoice.invoice_date)}</span></Info>
            <Info label={t('تاريخ الاستحقاق')}>
              <span className="tabular-nums">{formatDate(invoice.due_date)}</span>{' '}
              <span className="text-xs text-slate-500">({invoice.is_cash ? t('نقدي') : t('آجل')})</span>
            </Info>
          </dl>
          {invoice.notes ? (
            <div className="rounded-lg bg-slate-50 px-3 py-2"><Info label={t('ملاحظات')}>{invoice.notes}</Info></div>
          ) : null}
          <Totals invoice={invoice} />
          {!cancelled && invoice.remaining_amount !== null && invoice.remaining_amount !== undefined ? (
            <div className="space-y-1.5" data-testid="invoice-collection">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{t('نسبة التحصيل')}</span>
                <span className="font-medium tabular-nums text-slate-700">{collectedPercent}%</span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label={t('نسبة التحصيل')}
                aria-valuenow={collectedPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${collectedPercent}%` }} />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-slate-600">{t('المحصّل')}: <AmountText value={invoice.collected_amount} className="text-emerald-700" /></span>
                <span className="text-slate-600">{t('المتبقي')}: <AmountText value={invoice.remaining_amount} className={Number(invoice.remaining_amount) > 0 ? 'text-amber-700' : 'text-emerald-700'} /></span>
              </div>
            </div>
          ) : null}
        </aside>

        <div className="min-w-0 space-y-4 xl:order-1">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <h2 className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 font-semibold text-slate-800">
              {t('البنود')}
              <span className="rounded-full bg-navy-50 px-2 py-0.5 text-xs font-medium text-navy-700">{lines.length}</span>
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr className="[&>th:not(:first-child)]:border-s [&>th:not(:first-child)]:border-slate-200">
                    <th className="w-10 px-3 py-2 text-center font-medium">#</th>
                    <th className="px-3 py-2 text-start font-medium">{t('البيان')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('الكمية')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('سعر الوحدة')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('الإجمالي')}</th>
                    {hasAllowance ? <th className="px-3 py-2 text-start font-medium">{t('رد السائق')}</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, index) => (
                    <tr key={line.id} className="border-t border-slate-100 [&>td:not(:first-child)]:border-s [&>td:not(:first-child)]:border-slate-100">
                      <td className="px-3 py-2 text-center text-slate-400">{index + 1}</td>
                      <td className="px-3 py-2">
                        <span
                          className={cn(
                            'me-1.5 inline-block rounded px-1.5 py-0.5 text-[11px] font-medium',
                            LINE_TYPES[line.type].tone
                          )}
                        >
                          {LINE_TYPES[line.type].label()}
                        </span>
                        {line.description}
                        {line.unit_price !== line.base_price ? (
                          <span className="ms-1 text-xs text-sky-700">({t('زيادة على')} {formatAmount(line.base_price)})</span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums">{Number(line.quantity)}</td>
                      <td className="px-3 py-2"><AmountText value={line.unit_price} /></td>
                      <td className="px-3 py-2"><AmountText value={line.total} className="font-semibold" /></td>
                      {hasAllowance ? (
                        <td className="px-3 py-2 text-xs text-slate-500">
                          {line.driver && Number(line.driver_allowance) > 0 ? `${localizedName(line.driver)} · ${formatAmount(line.driver_allowance)}` : '—'}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4" data-testid="invoice-receipts">
            <h2 className="flex items-center gap-2 font-semibold text-slate-800">
              {t('سندات القبض')}
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{receipts.length}</span>
            </h2>
            {receipts.length === 0 ? (
              <p className="text-sm text-slate-500">{t('لا توجد سندات قبض على الفاتورة.')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-2 py-1.5 text-start font-medium">{t('رقم السند / التاريخ')}</th>
                      <th className="px-2 py-1.5 text-start font-medium">{t('استُلم في')}</th>
                      <th className="px-2 py-1.5 text-start font-medium">{t('المبلغ المخصص للفاتورة')}</th>
                      <th className="px-2 py-1.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {receipts.map((receipt) => (
                      <tr key={receipt.id} className="border-t border-slate-100">
                        <td className="px-2 py-1.5">
                          {!canPrintReceipts ? <span className="font-mono font-semibold text-slate-700">{receipt.number}</span> : <button
                            type="button"
                            className="font-mono font-semibold text-navy-700 hover:underline"
                            onClick={() => void printClientReceipt(receipt.id, side)}
                            title={t('عرض السند')}
                          >
                            {receipt.number}
                          </button>}
                          <span className="block text-[11px] tabular-nums text-slate-500">{formatDate(receipt.receipt_date)}</span>
                        </td>
                        <td className="px-2 py-1.5">
                          {receipt.source === 'deposits' ? (
                            <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">{t('من الأمانات')}</span>
                          ) : (receipt.cash_account ?? '—')}
                        </td>
                        <td className="px-2 py-1.5"><AmountText value={receipt.amount} /></td>
                        <td className="px-2 py-1.5 text-end">
                          {canPrintReceipts ? <button
                            type="button"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                            onClick={() => void printClientReceipt(receipt.id, side)}
                            aria-label={`${t('طباعة')} ${receipt.number}`}
                          >
                            <Printer className="h-4 w-4" />
                          </button> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {notes.length === 0 ? (
            <p className="px-1 text-sm text-slate-500">{t('لا توجد إشعارات. أي تغيير على الفاتورة يكون بإشعار تخفيض أو إضافة.')}</p>
          ) : (
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="flex items-center gap-2 font-semibold text-slate-800">
                {t('الإشعارات على الفاتورة')}
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{notes.length}</span>
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm" data-testid="invoice-notes">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-2 py-1.5 text-start font-medium">{t('الإشعار')}</th>
                      <th className="px-2 py-1.5 text-start font-medium">{t('الرقم')}</th>
                      <th className="px-2 py-1.5 text-start font-medium">{t('التاريخ')}</th>
                      <th className="px-2 py-1.5 text-start font-medium">{t('السبب')}</th>
                      <th className="px-2 py-1.5 text-start font-medium">{t('الإجمالي')}</th>
                      <th className="px-2 py-1.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {notes.map((note) => (
                      <tr key={note.id} className="border-t border-slate-100">
                        <td className="px-2 py-1.5">
                          <p className={cn('font-medium', note.type === 'reduction' ? 'text-amber-700' : 'text-sky-700')}>{note.type_label}</p>
                          <p className="text-xs text-slate-400">{note.formal_label}{note.automatic ? ` · ${t('تلقائي عند الإلغاء')}` : ''}</p>
                        </td>
                        <td className="px-2 py-1.5 font-mono">{note.number}</td>
                        <td className="px-2 py-1.5 text-xs tabular-nums">{formatDate(note.note_date)}</td>
                        <td className="px-2 py-1.5">{note.reason}</td>
                        <td className="px-2 py-1.5 font-mono tabular-nums" dir="ltr">{note.type === 'reduction' ? '−' : '+'}{formatAmount(note.total)}</td>
                        <td className="px-2 py-1.5 text-end">
                          <button
                            type="button"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                            onClick={() => void printClientInvoiceNote(note.id, side)}
                            aria-label={`${t('طباعة')} ${note.number}`}
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>

      {noteType ? <NoteDialog side={side} invoice={invoice} type={noteType} onClose={() => setNoteType(null)} /> : null}
      {detailsOpen ? <DueDateDialog side={side} invoice={invoice} onClose={() => setDetailsOpen(false)} /> : null}
      {cancelOpen ? <CancelDialog side={side} invoice={invoice} onClose={() => setCancelOpen(false)} /> : null}
    </TransportListPageLayout>
  )
}

function Totals({ invoice }: { invoice: ClientInvoice }) {
  const row = (label: string, value: string, strong = false) => (
    <div className={cn('flex justify-between gap-4 px-3 py-1.5 text-sm', strong ? 'bg-navy-800 py-2.5 font-bold text-white' : 'text-slate-600')}>
      <span>{label}</span>
      <span dir="ltr" className={cn('font-mono tabular-nums', strong && 'text-lg')}>{formatAmount(value)}</span>
    </div>
  )
  const changed = invoice.balance_total !== invoice.total

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      {row(t('الإجمالي قبل الضريبة'), invoice.subtotal)}
      {row(`${t('ضريبة القيمة المضافة')} (${Number(invoice.tax_rate)}%)`, invoice.tax_amount)}
      {row(t('الإجمالي شامل الضريبة'), invoice.total, !changed)}
      {changed ? row(t('صافي الفاتورة بعد الإشعارات'), invoice.balance_total, true) : null}
    </div>
  )
}

function NoteDialog({ side, invoice, type, onClose }: { side: InvoiceSide; invoice: ClientInvoice; type: ClientInvoiceNoteType; onClose: () => void }) {
  const add = useAddClientInvoiceNote(side)
  const rows: NoteLineRow[] = (invoice.lines ?? []).map((line) => ({ id: line.id, description: line.description, quantity: line.quantity, currentUnitPrice: line.current_unit_price ?? line.unit_price }))
  const [prices, setPrices] = useState<Record<number, string>>({})
  const [date, setDate] = useState(today())
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sent, setSent] = useState<{ line_id: number }[]>([])
  const meta = NOTE_TYPE_META[type]
  const rate = Number(invoice.tax_rate)
  const draft = draftNoteLines(rows, prices, type)
  const vatCents = Math.round((draft.subtotalCents * rate) / 100)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (draft.payload.length === 0) missing.lines = t('اكتب سعر الوحدة الجديد لبند واحد على الأقل')
    if (Object.keys(draft.invalid).length > 0) missing.lines = t('صحّح الأسعار المظللة باللون الأحمر')
    if (!reason.trim()) missing.reason = t('اكتب السبب')
    if (Object.keys(missing).length) return setErrors(missing)
    setSent(draft.payload)
    add.mutate(
      { id: invoice.id, data: { type, note_date: date, reason: reason.trim(), lines: draft.payload } },
      { onSuccess: onClose, onError: (error: unknown) => setErrors(fieldErrors(error)) },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-3xl">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{meta.label} <span className="text-sm font-normal text-slate-500">({meta.formal})</span></DialogTitle>
            <DialogDescription>{meta.hint} — {t('على الفاتورة')} {invoice.number}</DialogDescription>
          </DialogHeader>
          <NoteLinesTable
            rows={rows}
            type={type}
            prices={prices}
            onChange={(lineId, value) => setPrices((current) => ({ ...current, [lineId]: value }))}
            draft={draft}
            errors={lineErrors(errors, sent)}
          />
          {draft.subtotalCents > 0 ? (
            <p className="text-sm text-slate-600" data-testid="note-total">
              {t('الفرق قبل الضريبة')}: <span dir="ltr" className="font-mono">{formatAmount(fromCents(draft.subtotalCents))}</span>
              {rate > 0 ? <> + {t('ضريبة')} {rate}% = <span dir="ltr" className="font-mono">{formatAmount(fromCents(vatCents))}</span></> : null}
              {' · '}{t('الإجمالي')} <span dir="ltr" className="font-mono font-semibold">{formatAmount(fromCents(draft.subtotalCents + vatCents))}</span>
            </p>
          ) : null}
          {errors.lines ? <p className="text-sm text-red-500">{errors.lines}</p> : null}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="note-date">{t('التاريخ')} <span className="text-red-500">*</span></Label>
              <FieldInput id="note-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
              {errors.note_date ? <p className="text-sm text-red-500">{errors.note_date}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="note-reason">{t('السبب')} <span className="text-red-500">*</span></Label>
              <textarea id="note-reason" className="input min-h-[56px] w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
              {errors.reason ? <p className="text-sm text-red-500">{errors.reason}</p> : null}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('إلغاء')}</Button>
            <Button type="submit" disabled={add.isPending || draft.payload.length === 0}>
              {add.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
              {t('إصدار الإشعار')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function CancelDialog({ side, invoice, onClose }: { side: InvoiceSide; invoice: ClientInvoice; onClose: () => void }) {
  const cancel = useCancelClientInvoice(side)
  const [reason, setReason] = useState('')
  const left = invoice.container_left === true
  const mayCancelLeft = useAuthStore((state) => state.hasPermission(YARD_INVOICES_CANCEL_RELEASED))

  if (left && !mayCancelLeft) {
    return (
      <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('إلغاء الفاتورة')} {invoice.number}</DialogTitle>
            <DialogDescription>{t('خرجت حاوية هذه الفاتورة من الساحة، فإلغاؤها يحتاج موافقة المدير.')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء الفاتورة')} {invoice.number}</DialogTitle>
          <DialogDescription>
            {side === 'transport'
              ? t('سيُصدر إشعار تخفيض تلقائياً بالمتبقي من الفاتورة، وتعود البنود متاحة للفوترة، ويُعكس رد السائق.')
              : t('سيُصدر إشعار تخفيض تلقائياً بالمتبقي من الفاتورة، وتعود الحاويات متاحة للفوترة.')}{' '}
            <span dir="ltr" className="font-mono font-semibold">{formatAmount(invoice.balance_total)}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="cancel-reason">{t('سبب الإلغاء')} {left ? <span className="text-red-500">*</span> : null}</Label>
          <textarea id="cancel-reason" className="input min-h-[56px] w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            type="button"
            className="bg-red-600 hover:bg-red-700"
            disabled={cancel.isPending || (left && reason.trim() === '')}
            onClick={() => cancel.mutate({ id: invoice.id, reason: reason.trim() || null }, { onSuccess: onClose })}
          >
            {cancel.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {t('تأكيد الإلغاء')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Only the due date: everything printed on the tax invoice changes by a note. */
function DueDateDialog({ side, invoice, onClose }: { side: InvoiceSide; invoice: ClientInvoice; onClose: () => void }) {
  const update = useUpdateClientInvoiceDueDate(side)
  const [dueDate, setDueDate] = useState(invoice.due_date ?? invoice.invoice_date)
  const [error, setError] = useState<string | null>(null)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!dueDate || dueDate < invoice.invoice_date) return setError(t('تاريخ الاستحقاق لا يكون قبل تاريخ الفاتورة'))
    update.mutate({ id: invoice.id, dueDate }, { onSuccess: onClose, onError: (err: unknown) => setError(fieldErrors(err).due_date ?? null) })
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t('تعديل البيانات')} — {invoice.number}</DialogTitle>
            <DialogDescription>{t('تاريخ الاستحقاق فقط. أي تغيير في المبالغ أو البنود يكون بإشعار.')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="cdet-due">{t('تاريخ الاستحقاق')}</Label>
            <FieldInput id="cdet-due" type="date" min={invoice.invoice_date} value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
            {error ? <p className="text-sm text-red-500">{error}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('إلغاء')}</Button>
            <Button type="submit" disabled={update.isPending}>
              {update.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
              {t('حفظ')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
