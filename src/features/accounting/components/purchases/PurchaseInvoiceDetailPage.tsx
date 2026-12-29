import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, FileMinus, FilePlus, FileText, Loader2, Pencil, Truck, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { localizedName } from '@/i18n/locale'
import { useAuthStore } from '@/store/authStore'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { PURCHASE_SIDES, VOUCHER_SIDES } from '../../constants/documentSides'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { useAddPurchaseInvoiceNote, useCancelPurchaseInvoice, usePurchaseInvoice, useUpdatePurchaseInvoiceDetails } from '../../hooks/usePurchaseInvoices'
import type { PurchaseInvoice, PurchaseInvoiceNoteType } from '../../types/purchaseInvoice.type'
import { fieldErrors, fromCents, today } from '../expenses/expenseFormUtils'
import { NoteLinesTable } from '../invoices/NoteLinesTable'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge, type DocStatusTone } from '../shared/DocStatusBadge'
import { formatAmount } from '../shared/formatAmount'
import { draftNoteLines, lineErrors, type NoteLineRow } from '../invoices/noteLines'
import { PartyAdvancesSection } from './PartyAdvancesSection'

const PAYMENT_BADGE: Record<'unpaid' | 'partial' | 'paid', { tone: DocStatusTone; label: () => string }> = {
  unpaid: { tone: 'pending', label: () => t('غير مسددة') },
  partial: { tone: 'done', label: () => t('مسددة جزئياً') },
  paid: { tone: 'active', label: () => t('مسددة') },
}

/** Same plain names as on sales; the formal purchase name underneath. */
const NOTE_TYPE_META: Record<PurchaseInvoiceNoteType, { label: string; formal: string; hint: string }> = {
  reduction: { get label() { return t('إشعار تخفيض') }, get formal() { return t('إشعار مدين') }, get hint() { return t('يقلل قيمة الفاتورة: خصم من المورد، مرتجع، أو خطأ في السعر') } },
  addition: { get label() { return t('إشعار إضافة') }, get formal() { return t('إشعار دائن') }, get hint() { return t('يزيد قيمة الفاتورة: فرق سعر أو بند لم يُدرج') } },
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-800">{children}</dd>
    </div>
  )
}

/** One purchase invoice: its lines, its notes, a reduction / addition note and cancelling. Never edited. */
export function PurchaseInvoiceDetailPage({ side = 'transport' }: { side?: InvoiceSide }) {
  const { path, ...can } = PURCHASE_SIDES[side]
  const params = useParams()
  const id = Number(params.invoiceId)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: invoice, isLoading } = usePurchaseInvoice(id, side)
  const [noteType, setNoteType] = useState<PurchaseInvoiceNoteType | null>(null)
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
  const payments = invoice.payments ?? []
  const paid = invoice.payment_method === 'credit' && Number(invoice.paid_amount ?? 0) > 0

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link to={path} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
            <ArrowRight className="h-4 w-4 ltr:rotate-180" />
            {side === 'yards' ? t('فواتير موردي الساحات') : t('فواتير المشتريات')}
          </Link>
          <h1 className="sr-only">{t('فاتورة مشتريات')} {invoice.number}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {!cancelled && hasPermission(can.editDetails) ? (
            <Button variant="outline" onClick={() => setDetailsOpen(true)}>
              <Pencil className="ms-1 h-4 w-4" />
              {t('تعديل البيانات')}
            </Button>
          ) : null}
          {!cancelled && !opening && hasPermission(can.notes) ? (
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
          {!cancelled && !opening && hasPermission(can.cancel) ? (
            <Button
              variant="outline"
              className="text-red-600 hover:bg-red-50"
              onClick={() => setCancelOpen(true)}
              disabled={paid}
              title={paid ? t('على الفاتورة سداد؛ أصدر إشعار تخفيض بدلاً من الإلغاء') : undefined}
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
              {invoice.party_type === 'carrier' ? <Truck className="h-6 w-6" aria-hidden /> : <FileText className="h-6 w-6" aria-hidden />}
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn('font-mono text-xl font-bold', cancelled ? 'text-slate-400 line-through' : 'text-slate-900')}>{invoice.number}</span>
                <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغاة') : t('نشطة')} />
                {!cancelled && invoice.payment_status ? (
                  <DocStatusBadge tone={PAYMENT_BADGE[invoice.payment_status].tone} label={PAYMENT_BADGE[invoice.payment_status].label()} />
                ) : null}
                {opening ? <DocStatusBadge tone="pending" label={t('رصيد افتتاحي')} /> : null}
              </div>
              <p className="text-sm font-medium text-slate-600">
                <span className="text-xs font-normal text-slate-400">{invoice.party_type === 'carrier' ? t('الناقل') : t('المورد العمومي')}: </span>
                {invoice.party ? localizedName(invoice.party) : '—'}
                {invoice.yard ? <span className="font-normal text-slate-500"> · {localizedName(invoice.yard)}</span> : null}
              </p>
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
          <Info label={t('تاريخ الفاتورة')}><span className="tabular-nums">{formatDate(invoice.invoice_date)}</span></Info>
          <Info label={t('تاريخ الاستحقاق')}>
            <span className="tabular-nums">{formatDate(invoice.due_date)}</span>{' '}
            <span className="text-xs text-slate-500">({invoice.payment_method === 'credit' ? t('آجل') : t('نقدي')})</span>
          </Info>
          <Info label={t('طريقة الدفع')}>{invoice.payment_method === 'credit' ? t('آجل (ذمم)') : invoice.cash_account ? localizedName(invoice.cash_account) : t('نقداً')}</Info>
          <Info label={t('رقم فاتورة المورد')}>
            <span className="font-mono">{invoice.supplier_invoice_number ?? '—'}</span>
            {invoice.supplier_invoice_date ? <span className="ms-1.5 text-xs tabular-nums text-slate-500">({formatDate(invoice.supplier_invoice_date)})</span> : null}
          </Info>
          {invoice.description ? <div className="col-span-full rounded-lg bg-slate-50 px-4 py-3"><Info label={t('البيان')}>{invoice.description}</Info></div> : null}
        </dl>
      </section>

      <PartyAdvancesSection side={side} invoice={invoice} />

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-2 text-start">#</th>
              <th className="p-2 text-start">{t('البيان')}</th>
              <th className="p-2 text-start">{t('حساب الصرف')}</th>
              <th className="p-2 text-start">{t('الكمية')}</th>
              <th className="p-2 text-start">{t('سعر الوحدة')}</th>
              <th className="p-2 text-start">{t('الإجمالي')}</th>
            </tr>
          </thead>
          <tbody>
            {(invoice.lines ?? []).map((line, index) => (
              <tr key={line.id} className="border-t border-slate-100">
                <td className="p-2">{index + 1}</td>
                <td className="p-2">
                  {line.description}
                  {line.shipment ? <span className="block font-mono text-xs text-slate-500">{line.shipment.transaction_number}</span> : null}
                  {line.vehicle ? <span className="block text-xs text-slate-500">{t('المركبة')}: <span dir="ltr">{line.vehicle.plate_number}</span></span> : null}
                  {line.fixed_asset ? <span className="block text-xs text-slate-500">{t('أصل ثابت')}: <span dir="ltr" className="font-mono">{line.fixed_asset.number}</span></span> : null}
                </td>
                <td className="p-2 text-xs">{line.expense_account ? `${line.expense_account.code} ${localizedName(line.expense_account)}` : '—'}</td>
                <td className="p-2 font-mono">{Number(line.quantity)}</td>
                <td className="p-2"><AmountText value={line.unit_price} size="sm" /></td>
                <td className="p-2"><AmountText value={line.total} size="sm" className="font-semibold" /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <Totals invoice={invoice} />
      </div>

      {invoice.payment_method === 'credit' ? (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5" data-testid="purchase-invoice-payments">
          <h2 className="font-semibold text-slate-800">{t('سندات السداد')}</h2>
          {payments.length === 0 ? (
            <p className="text-sm text-slate-500">{t('لا توجد سندات سداد على الفاتورة.')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-slate-500">
                  <tr>
                    <th className="p-2 text-start">{t('الرقم / التاريخ')}</th>
                    <th className="p-2 text-start">{t('دُفع من')}</th>
                    <th className="p-2 text-start">{t('المبلغ المخصص للفاتورة')}</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id} className="border-t border-slate-100">
                      <td className="p-2">
                        {hasPermission(VOUCHER_SIDES[side].index) ? (
                          <Link to={`${VOUCHER_SIDES[side].path}/${payment.id}`} className="font-mono font-semibold text-navy-700 hover:underline">{payment.number}</Link>
                        ) : <span className="font-mono font-semibold text-slate-700">{payment.number}</span>}
                        <span className="block text-[11px] tabular-nums text-slate-500">{formatDate(payment.voucher_date)}</span>
                      </td>
                      <td className="p-2">{payment.cash_account ?? '—'}</td>
                      <td className="p-2"><AmountText value={payment.amount} size="sm" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-800">{t('الإشعارات على الفاتورة')}</h2>
        {notes.length === 0 ? (
          <p className="text-sm text-slate-500">{t('لا توجد إشعارات. أي تغيير على الفاتورة يكون بإشعار تخفيض أو إضافة.')}</p>
        ) : (
          <table className="w-full text-sm" data-testid="purchase-invoice-notes">
            <thead className="text-slate-500">
              <tr>
                <th className="p-2 text-start">{t('الإشعار')}</th>
                <th className="p-2 text-start">{t('الرقم')}</th>
                <th className="p-2 text-start">{t('التاريخ')}</th>
                <th className="p-2 text-start">{t('على البند')}</th>
                <th className="p-2 text-start">{t('السبب')}</th>
                <th className="p-2 text-start">{t('الإجمالي')}</th>
              </tr>
            </thead>
            <tbody>
              {notes.map((note) => (
                <tr key={note.id} className="border-t border-slate-100">
                  <td className="p-2">
                    <p className={cn('font-medium', note.type === 'reduction' ? 'text-amber-700' : 'text-sky-700')}>{NOTE_TYPE_META[note.type].label}</p>
                    <p className="text-xs text-slate-400">{note.formal_label}{note.automatic ? ` · ${t('تلقائي عند الإلغاء')}` : ''}</p>
                  </td>
                  <td className="p-2 font-mono">{note.number}</td>
                  <td className="p-2 text-xs">{formatDate(note.note_date)}</td>
                  <td className="p-2 text-xs">{note.lines.length ? note.lines.map((line) => line.description).join('، ') : '—'}</td>
                  <td className="p-2">{note.reason}</td>
                  <td className="p-2 font-mono" dir="ltr">{note.type === 'reduction' ? '−' : '+'}{formatAmount(note.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {noteType ? <NoteDialog side={side} invoice={invoice} type={noteType} onClose={() => setNoteType(null)} /> : null}
      {detailsOpen ? <DetailsDialog side={side} invoice={invoice} onClose={() => setDetailsOpen(false)} /> : null}
      {cancelOpen ? <CancelDialog side={side} invoice={invoice} onClose={() => setCancelOpen(false)} /> : null}
    </TransportListPageLayout>
  )
}

function Totals({ invoice }: { invoice: PurchaseInvoice }) {
  const row = (label: string, value: string | null, strong = false) => (
    <div className={cn('flex justify-between gap-6 px-4 py-1.5 text-sm', strong && 'bg-navy-900 font-bold text-white')}>
      <span>{label}</span>
      <span dir="ltr" className="font-mono tabular-nums">{formatAmount(value)}</span>
    </div>
  )
  const changed = invoice.balance_total !== invoice.total

  return (
    <div className="ms-auto w-full max-w-sm border-t border-slate-200">
      {row(t('الإجمالي قبل الضريبة'), invoice.subtotal)}
      {row(`${t('ضريبة القيمة المضافة')} (${Number(invoice.tax_rate)}%)`, invoice.tax_amount)}
      {row(t('الإجمالي شامل الضريبة'), invoice.total, !changed)}
      {changed ? row(t('صافي الفاتورة بعد الإشعارات'), invoice.balance_total, true) : null}
      {invoice.payment_method === 'credit' ? (
        <>
          {row(t('المدفوع'), invoice.paid_amount)}
          {row(t('المتبقي'), invoice.remaining_amount)}
        </>
      ) : null}
    </div>
  )
}

function NoteDialog({ side, invoice, type, onClose }: { side: InvoiceSide; invoice: PurchaseInvoice; type: PurchaseInvoiceNoteType; onClose: () => void }) {
  const add = useAddPurchaseInvoiceNote(side)
  const rows: NoteLineRow[] = (invoice.lines ?? []).map((line) => ({ id: line.id, description: line.description, quantity: line.quantity, currentUnitPrice: line.current_unit_price ?? line.unit_price ?? '0' }))
  const [prices, setPrices] = useState<Record<number, string>>({})
  const [date, setDate] = useState(today())
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sent, setSent] = useState<{ line_id: number }[]>([])
  const meta = NOTE_TYPE_META[type]
  const rate = invoice.taxable ? Number(invoice.tax_rate) : 0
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
              <Label htmlFor="pnote-date">{t('التاريخ')} <span className="text-red-500">*</span></Label>
              <FieldInput id="pnote-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
              {errors.note_date ? <p className="text-sm text-red-500">{errors.note_date}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="pnote-reason">{t('السبب')} <span className="text-red-500">*</span></Label>
              <textarea id="pnote-reason" className="input min-h-[56px] w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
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

function CancelDialog({ side, invoice, onClose }: { side: InvoiceSide; invoice: PurchaseInvoice; onClose: () => void }) {
  const cancel = useCancelPurchaseInvoice(side)
  const [reason, setReason] = useState('')

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء الفاتورة')} {invoice.number}</DialogTitle>
          <DialogDescription>
            {side === 'yards' ? t('سيُصدر إشعار تخفيض تلقائياً بالمتبقي من الفاتورة.') : t('سيُصدر إشعار تخفيض تلقائياً بالمتبقي من الفاتورة، وتعود رحلات الناقل متاحة للفوترة.')}{' '}
            <span dir="ltr" className="font-mono font-semibold">{formatAmount(invoice.balance_total)}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="pcancel-reason">{t('سبب الإلغاء')}</Label>
          <textarea id="pcancel-reason" className="input min-h-[56px] w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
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

/** Data outside the journal entry only; amounts, lines and dates that move the entry change by a note. */
function DetailsDialog({ side, invoice, onClose }: { side: InvoiceSide; invoice: PurchaseInvoice; onClose: () => void }) {
  const update = useUpdatePurchaseInvoiceDetails(side)
  const credit = invoice.payment_method === 'credit'
  const [number, setNumber] = useState(invoice.supplier_invoice_number ?? '')
  const [supplierDate, setSupplierDate] = useState(invoice.supplier_invoice_date ?? '')
  const [description, setDescription] = useState(invoice.description ?? '')
  const [dueDate, setDueDate] = useState(invoice.due_date ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (credit && dueDate && dueDate < invoice.invoice_date) {
      return setErrors({ due_date: t('تاريخ الاستحقاق لا يكون قبل تاريخ الفاتورة') })
    }
    update.mutate(
      {
        id: invoice.id,
        data: {
          supplier_invoice_number: number.trim() || null,
          supplier_invoice_date: supplierDate || null,
          description: description.trim() || null,
          ...(credit && dueDate ? { due_date: dueDate } : {}),
        },
      },
      { onSuccess: onClose, onError: (error: unknown) => setErrors(fieldErrors(error)) },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t('تعديل البيانات')} — {invoice.number}</DialogTitle>
            <DialogDescription>{t('هذه البيانات لا تغيّر القيد. المبالغ والبنود والتواريخ المؤثرة في القيد تتغير بإشعار.')}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pdet-number">{t('رقم فاتورة المورد')}</Label>
              <FieldInput id="pdet-number" value={number} onChange={(event) => setNumber(event.target.value)} />
              {errors.supplier_invoice_number ? <p className="text-sm text-red-500">{errors.supplier_invoice_number}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="pdet-sdate">{t('تاريخ فاتورة المورد')}</Label>
              <FieldInput id="pdet-sdate" type="date" value={supplierDate} onChange={(event) => setSupplierDate(event.target.value)} />
              {errors.supplier_invoice_date ? <p className="text-sm text-red-500">{errors.supplier_invoice_date}</p> : null}
            </div>
          </div>
          {credit ? (
            <div className="space-y-2">
              <Label htmlFor="pdet-due">{t('تاريخ الاستحقاق')}</Label>
              <FieldInput id="pdet-due" type="date" min={invoice.invoice_date} value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
              {errors.due_date ? <p className="text-sm text-red-500">{errors.due_date}</p> : null}
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="pdet-desc">{t('البيان')}</Label>
            <textarea id="pdet-desc" className="input min-h-[56px] w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
            {errors.description ? <p className="text-sm text-red-500">{errors.description}</p> : null}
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
