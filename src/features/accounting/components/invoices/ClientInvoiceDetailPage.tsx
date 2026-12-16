import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, FileMinus, FilePlus, HandCoins, Loader2, Pencil, Printer, ReceiptText, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { localizedName } from '@/i18n/locale'
import { useAuthStore } from '@/store/authStore'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { CLIENT_INVOICES_CANCEL, CLIENT_INVOICES_EDIT_DETAILS, CLIENT_INVOICES_NOTES, CLIENT_RECEIPTS_STORE } from '../../constants/permissions'
import { useAddClientInvoiceNote, useCancelClientInvoice, useClientInvoice, useUpdateClientInvoiceDueDate } from '../../hooks/useClientInvoices'
import type { ClientInvoice, ClientInvoiceNoteType } from '../../types/clientInvoice.type'
import { fieldErrors, fromCents, today } from '../expenses/expenseFormUtils'
import { NoteLinesTable } from './NoteLinesTable'
import { draftNoteLines, lineErrors, type NoteLineRow } from './noteLines'
import { printClientInvoice, printClientInvoiceNote, printClientReceipt } from '../vouchers/printPdf'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge, type DocStatusTone } from '../shared/DocStatusBadge'
import { formatAmount } from '../shared/formatAmount'

const LIST = '/accounting/client-invoices'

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
export function ClientInvoiceDetailPage() {
  const params = useParams()
  const id = Number(params.invoiceId)
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: invoice, isLoading } = useClientInvoice(id)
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

  const cancelled = invoice.status === 'cancelled'
  const opening = invoice.is_opening === true
  const notes = invoice.invoice_notes ?? []
  const collected = Number(invoice.collected_amount ?? 0) > 0

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
            <ArrowRight className="h-4 w-4" />
            {t('فواتير العملاء')}
          </Link>
          <h1 className="sr-only">{t('فاتورة')} {invoice.number}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {!cancelled && Number(invoice.remaining_amount ?? 0) > 0 && hasPermission(CLIENT_RECEIPTS_STORE) ? (
            <Button onClick={() => navigate(`/accounting/client-receipts/new?client_id=${invoice.client?.id ?? ''}&invoice_id=${invoice.id}`)}>
              <HandCoins className="ms-1 h-4 w-4" />
              {t('تحصيل')}
            </Button>
          ) : null}
          {!opening ? (
            <Button variant="outline" onClick={() => void printClientInvoice(invoice.id)}>
              <Printer className="ms-1 h-4 w-4" />
              {t('طباعة الفاتورة')}
            </Button>
          ) : null}
          {!cancelled && hasPermission(CLIENT_INVOICES_EDIT_DETAILS) ? (
            <Button variant="outline" onClick={() => setDetailsOpen(true)}>
              <Pencil className="ms-1 h-4 w-4" />
              {t('تعديل البيانات')}
            </Button>
          ) : null}
          {!cancelled && !opening && hasPermission(CLIENT_INVOICES_NOTES) ? (
            <>
              <Button variant="outline" onClick={() => setNoteType('reduction')}>
                <FileMinus className="ms-1 h-4 w-4" />
                {NOTE_TYPE_META.reduction.label}
              </Button>
              <Button variant="outline" onClick={() => setNoteType('addition')}>
                <FilePlus className="ms-1 h-4 w-4" />
                {NOTE_TYPE_META.addition.label}
              </Button>
            </>
          ) : null}
          {!cancelled && !opening && hasPermission(CLIENT_INVOICES_CANCEL) ? (
            <Button
              variant="outline"
              className="text-red-600 hover:bg-red-50"
              onClick={() => setCancelOpen(true)}
              disabled={collected}
              title={collected ? t('على الفاتورة تحصيل؛ أصدر إشعار تخفيض بدلاً من الإلغاء') : undefined}
            >
              <XCircle className="ms-1 h-4 w-4" />
              {t('إلغاء الفاتورة')}
            </Button>
          ) : null}
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-gradient-to-l from-slate-50 to-white p-4 sm:p-5">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
              <ReceiptText className="h-6 w-6" aria-hidden />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn('font-mono text-xl font-bold', cancelled ? 'text-slate-400 line-through' : 'text-slate-900')}>{invoice.number}</span>
                <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغاة') : t('مصدرة')} />
                {!cancelled && invoice.payment_status ? (
                  <DocStatusBadge tone={PAYMENT_BADGE[invoice.payment_status].tone} label={PAYMENT_BADGE[invoice.payment_status].label()} />
                ) : null}
                {opening ? <DocStatusBadge tone="pending" label={t('رصيد افتتاحي')} /> : null}
              </div>
              <p className="text-sm font-medium text-slate-600">{invoice.client ? localizedName(invoice.client) : '—'}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-6">
            <div className="text-end">
              <p className="text-xs text-slate-500">{t('صافي الفاتورة بعد الإشعارات')}</p>
              <AmountText value={invoice.balance_total} muted={cancelled} size="lg" />
            </div>
            {!cancelled && invoice.remaining_amount !== null && invoice.remaining_amount !== undefined ? (
              <div className="text-end">
                <p className="text-xs text-slate-500">{t('المتبقي')}</p>
                <AmountText value={invoice.remaining_amount} className={cn('text-lg', Number(invoice.remaining_amount) > 0 ? 'text-amber-700' : 'text-emerald-700')} />
              </div>
            ) : null}
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          <Info label={t('الشحنة')}><span className="font-mono">{invoice.shipment?.transaction_number ?? '—'}</span></Info>
          <Info label={t('تاريخ الفاتورة')}><span className="tabular-nums">{invoice.invoice_date}</span></Info>
          <Info label={t('تاريخ الاستحقاق')}><span className="tabular-nums">{invoice.due_date ?? '—'}</span> <span className="text-xs text-slate-500">({invoice.is_cash ? t('نقدي') : t('آجل')})</span></Info>
          <Info label={t('أصدرها')}>{invoice.created_by ?? '—'}</Info>
          {invoice.notes ? <div className="col-span-full rounded-lg bg-slate-50 px-4 py-3"><Info label={t('ملاحظات')}>{invoice.notes}</Info></div> : null}
        </dl>
      </section>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-2 text-start">#</th>
              <th className="p-2 text-start">{t('البيان')}</th>
              <th className="p-2 text-start">{t('الكمية')}</th>
              <th className="p-2 text-start">{t('سعر الوحدة')}</th>
              <th className="p-2 text-start">{t('الإجمالي')}</th>
              <th className="p-2 text-start">{t('رد السائق')}</th>
            </tr>
          </thead>
          <tbody>
            {(invoice.lines ?? []).map((line, index) => (
              <tr key={line.id} className="border-t border-slate-100">
                <td className="p-2">{index + 1}</td>
                <td className="p-2">
                  {line.description}
                  {line.unit_price !== line.base_price ? (
                    <span className="ms-1 text-xs text-sky-700">({t('زيادة على')} {formatMoney(line.base_price)})</span>
                  ) : null}
                </td>
                <td className="p-2 font-mono">{Number(line.quantity)}</td>
                <td className="p-2 font-mono tabular-nums" dir="ltr">{formatAmount(line.unit_price)}</td>
                <td className="p-2 font-mono font-semibold tabular-nums" dir="ltr">{formatAmount(line.total)}</td>
                <td className="p-2 text-xs text-slate-500">
                  {line.driver && Number(line.driver_allowance) > 0 ? `${localizedName(line.driver)} · ${formatMoney(line.driver_allowance)}` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Totals invoice={invoice} />
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4" data-testid="invoice-receipts">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-800">
            {t('سندات القبض')}
            <span className="ms-1.5 text-xs font-normal text-slate-400">({(invoice.receipts ?? []).length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span>{t('المحصّل')}: <AmountText value={invoice.collected_amount} className="text-emerald-700" /></span>
            <span>{t('المتبقي')}: <AmountText value={invoice.remaining_amount} className={Number(invoice.remaining_amount ?? 0) > 0 ? 'text-amber-700' : undefined} /></span>
          </div>
        </div>
        {(invoice.receipts ?? []).length === 0 ? (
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
                {(invoice.receipts ?? []).map((receipt) => (
                  <tr key={receipt.id} className="border-t border-slate-100">
                    <td className="px-2 py-1.5">
                      <button
                        type="button"
                        className="font-mono font-semibold text-navy-700 hover:underline"
                        onClick={() => void printClientReceipt(receipt.id)}
                        title={t('عرض السند')}
                      >
                        {receipt.number}
                      </button>
                      <span className="block text-[11px] tabular-nums text-slate-500">{receipt.receipt_date}</span>
                    </td>
                    <td className="px-2 py-1.5">
                      {receipt.source === 'deposits' ? (
                        <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">{t('من الأمانات')}</span>
                      ) : (receipt.cash_account ?? '—')}
                    </td>
                    <td className="px-2 py-1.5"><AmountText value={receipt.amount} /></td>
                    <td className="px-2 py-1.5 text-end">
                      <button
                        type="button"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                        onClick={() => void printClientReceipt(receipt.id)}
                        aria-label={`${t('طباعة')} ${receipt.number}`}
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-800">{t('الإشعارات على الفاتورة')}</h2>
        {notes.length === 0 ? (
          <p className="text-sm text-slate-500">{t('لا توجد إشعارات. أي تغيير على الفاتورة يكون بإشعار تخفيض أو إضافة.')}</p>
        ) : (
          <table className="w-full text-sm" data-testid="invoice-notes">
            <thead className="text-slate-500">
              <tr>
                <th className="p-2 text-start">{t('الإشعار')}</th>
                <th className="p-2 text-start">{t('الرقم')}</th>
                <th className="p-2 text-start">{t('التاريخ')}</th>
                <th className="p-2 text-start">{t('السبب')}</th>
                <th className="p-2 text-start">{t('الإجمالي')}</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {notes.map((note) => (
                <tr key={note.id} className="border-t border-slate-100">
                  <td className="p-2">
                    <p className={cn('font-medium', note.type === 'reduction' ? 'text-amber-700' : 'text-sky-700')}>{note.type_label}</p>
                    <p className="text-xs text-slate-400">{note.formal_label}{note.automatic ? ` · ${t('تلقائي عند الإلغاء')}` : ''}</p>
                  </td>
                  <td className="p-2 font-mono">{note.number}</td>
                  <td className="p-2 text-xs">{note.note_date}</td>
                  <td className="p-2">{note.reason}</td>
                  <td className="p-2 font-mono" dir="ltr">{note.type === 'reduction' ? '−' : '+'}{formatMoney(note.total)}</td>
                  <td className="p-2">
                    <button
                      type="button"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                      onClick={() => void printClientInvoiceNote(note.id)}
                      aria-label={`${t('طباعة')} ${note.number}`}
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {noteType ? <NoteDialog invoice={invoice} type={noteType} onClose={() => setNoteType(null)} /> : null}
      {detailsOpen ? <DueDateDialog invoice={invoice} onClose={() => setDetailsOpen(false)} /> : null}
      {cancelOpen ? <CancelDialog invoice={invoice} onClose={() => setCancelOpen(false)} /> : null}
    </TransportListPageLayout>
  )
}

function Totals({ invoice }: { invoice: ClientInvoice }) {
  const row = (label: string, value: string, strong = false) => (
    <div className={cn('flex justify-between gap-6 px-4 py-1.5 text-sm', strong && 'bg-navy-900 font-bold text-white')}>
      <span>{label}</span>
      <span dir="ltr" className="font-mono">{formatMoney(value)}</span>
    </div>
  )
  const changed = invoice.balance_total !== invoice.total

  return (
    <div className="ms-auto w-full max-w-sm border-t border-slate-200">
      {row(t('الإجمالي قبل الضريبة'), invoice.subtotal)}
      {row(`${t('ضريبة القيمة المضافة')} (${Number(invoice.tax_rate)}%)`, invoice.tax_amount)}
      {row(t('الإجمالي شامل الضريبة'), invoice.total, !changed)}
      {changed ? row(t('صافي الفاتورة بعد الإشعارات'), invoice.balance_total, true) : null}
    </div>
  )
}

function NoteDialog({ invoice, type, onClose }: { invoice: ClientInvoice; type: ClientInvoiceNoteType; onClose: () => void }) {
  const add = useAddClientInvoiceNote()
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
              {t('الفرق قبل الضريبة')}: <span dir="ltr" className="font-mono">{formatMoney(fromCents(draft.subtotalCents))}</span>
              {rate > 0 ? <> + {t('ضريبة')} {rate}% = <span dir="ltr" className="font-mono">{formatMoney(fromCents(vatCents))}</span></> : null}
              {' · '}{t('الإجمالي')} <span dir="ltr" className="font-mono font-semibold">{formatMoney(fromCents(draft.subtotalCents + vatCents))}</span>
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

function CancelDialog({ invoice, onClose }: { invoice: ClientInvoice; onClose: () => void }) {
  const cancel = useCancelClientInvoice()
  const [reason, setReason] = useState('')

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء الفاتورة')} {invoice.number}</DialogTitle>
          <DialogDescription>
            {t('سيُصدر إشعار تخفيض تلقائياً بالمتبقي من الفاتورة، وتعود البنود متاحة للفوترة، ويُعكس رد السائق.')}{' '}
            <span dir="ltr" className="font-mono font-semibold">{formatMoney(invoice.balance_total)}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="cancel-reason">{t('سبب الإلغاء')}</Label>
          <textarea id="cancel-reason" className="input min-h-[56px] w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            type="button"
            className="bg-red-600 hover:bg-red-700"
            disabled={cancel.isPending}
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
function DueDateDialog({ invoice, onClose }: { invoice: ClientInvoice; onClose: () => void }) {
  const update = useUpdateClientInvoiceDueDate()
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
