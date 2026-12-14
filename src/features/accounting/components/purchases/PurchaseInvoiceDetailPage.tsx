import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, FileMinus, FilePlus, Loader2, Pencil, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { localizedName } from '@/i18n/locale'
import { useAuthStore } from '@/store/authStore'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { PURCHASE_INVOICES_CANCEL, PURCHASE_INVOICES_EDIT_DETAILS, PURCHASE_INVOICES_NOTES } from '../../constants/permissions'
import { useAddPurchaseInvoiceNote, useCancelPurchaseInvoice, usePurchaseInvoice, useUpdatePurchaseInvoiceDetails } from '../../hooks/usePurchaseInvoices'
import type { PurchaseInvoice, PurchaseInvoiceNoteType } from '../../types/purchaseInvoice.type'
import { fieldErrors, today } from '../expenses/expenseFormUtils'

const LIST = '/accounting/purchase-invoices'

/** Same plain names as on sales; the formal purchase name underneath. */
const NOTE_TYPE_META: Record<PurchaseInvoiceNoteType, { label: string; formal: string; hint: string }> = {
  reduction: { label: t('إشعار تخفيض'), formal: t('إشعار مدين'), hint: t('يقلل قيمة الفاتورة: خصم من المورد، مرتجع، أو خطأ في السعر') },
  addition: { label: t('إشعار إضافة'), formal: t('إشعار دائن'), hint: t('يزود قيمة الفاتورة: فرق سعر أو بند منسي') },
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <div className="mt-0.5 text-sm font-medium text-slate-800">{children}</div>
    </div>
  )
}

/** One purchase invoice: its lines, its notes, a reduction / addition note and cancelling. Never edited. */
export function PurchaseInvoiceDetailPage() {
  const params = useParams()
  const id = Number(params.invoiceId)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: invoice, isLoading } = usePurchaseInvoice(id)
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
  const paid = invoice.payment_method === 'credit' && Number(invoice.paid_amount ?? 0) > 0

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
            <ArrowRight className="h-4 w-4" />
            {t('فواتير المشتريات')}
          </Link>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            {t('فاتورة مشتريات')} <span className="font-mono">{invoice.number}</span>
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-normal', cancelled ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-700')}>
              {cancelled ? t('ملغاة') : t('نشطة')}
            </span>
            {opening ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-normal text-amber-700">{t('رصيد افتتاحي')}</span> : null}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {!cancelled && hasPermission(PURCHASE_INVOICES_EDIT_DETAILS) ? (
            <Button variant="outline" onClick={() => setDetailsOpen(true)}>
              <Pencil className="ms-1 h-4 w-4" />
              {t('تعديل البيانات')}
            </Button>
          ) : null}
          {!cancelled && !opening && hasPermission(PURCHASE_INVOICES_NOTES) ? (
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
          {!cancelled && !opening && hasPermission(PURCHASE_INVOICES_CANCEL) ? (
            <Button
              variant="outline"
              className="text-red-600 hover:bg-red-50"
              onClick={() => setCancelOpen(true)}
              disabled={paid}
              title={paid ? t('الفاتورة عليها سداد؛ اعمل إشعار تخفيض بدل الإلغاء') : undefined}
            >
              <XCircle className="ms-1 h-4 w-4" />
              {t('إلغاء الفاتورة')}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-4">
        <Info label={invoice.party_type === 'carrier' ? t('الناقل') : t('المورد العمومي')}>{invoice.party ? localizedName(invoice.party) : '—'}</Info>
        <Info label={t('تاريخ الفاتورة')}>{invoice.invoice_date}</Info>
        <Info label={t('تاريخ الاستحقاق')}>
          {invoice.due_date ?? '—'}{' '}
          <span className="text-xs text-slate-500">({invoice.payment_method === 'credit' ? t('آجل') : t('نقدي')})</span>
        </Info>
        <Info label={t('طريقة الدفع')}>{invoice.payment_method === 'credit' ? t('آجل (ذمم)') : invoice.cash_account ? localizedName(invoice.cash_account) : t('نقداً')}</Info>
        <Info label={t('رقم فاتورة المورد')}>{invoice.supplier_invoice_number ?? '—'}</Info>
        <Info label={t('تاريخ فاتورة المورد')}>{invoice.supplier_invoice_date ?? '—'}</Info>
        {invoice.description ? <div className="col-span-2"><Info label={t('البيان')}>{invoice.description}</Info></div> : null}
      </div>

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
                  {line.vehicle ? <span className="block text-xs text-slate-500">{t('السيارة')}: <span dir="ltr">{line.vehicle.plate_number}</span></span> : null}
                  {line.fixed_asset ? <span className="block text-xs text-slate-500">{t('أصل ثابت')}: <span dir="ltr" className="font-mono">{line.fixed_asset.number}</span></span> : null}
                </td>
                <td className="p-2 text-xs">{line.expense_account ? `${line.expense_account.code} ${localizedName(line.expense_account)}` : '—'}</td>
                <td className="p-2 font-mono">{Number(line.quantity)}</td>
                <td className="p-2 font-mono" dir="ltr">{formatMoney(line.unit_price)}</td>
                <td className="p-2 font-mono" dir="ltr">{formatMoney(line.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Totals invoice={invoice} />
      </div>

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
                  <td className="p-2 text-xs">{note.note_date}</td>
                  <td className="p-2 text-xs">{note.line ?? '—'}</td>
                  <td className="p-2">{note.reason}</td>
                  <td className="p-2 font-mono" dir="ltr">{note.type === 'reduction' ? '−' : '+'}{formatMoney(note.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {noteType ? <NoteDialog invoice={invoice} type={noteType} onClose={() => setNoteType(null)} /> : null}
      {detailsOpen ? <DetailsDialog invoice={invoice} onClose={() => setDetailsOpen(false)} /> : null}
      {cancelOpen ? <CancelDialog invoice={invoice} onClose={() => setCancelOpen(false)} /> : null}
    </TransportListPageLayout>
  )
}

function Totals({ invoice }: { invoice: PurchaseInvoice }) {
  const row = (label: string, value: string | null, strong = false) => (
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
      {invoice.payment_method === 'credit' ? (
        <>
          {row(t('المدفوع'), invoice.paid_amount)}
          {row(t('المتبقي'), invoice.remaining_amount)}
        </>
      ) : null}
    </div>
  )
}

function NoteDialog({ invoice, type, onClose }: { invoice: PurchaseInvoice; type: PurchaseInvoiceNoteType; onClose: () => void }) {
  const add = useAddPurchaseInvoiceNote()
  const lines = invoice.lines ?? []
  const [lineId, setLineId] = useState<number | null>(lines[0]?.id ?? null)
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today())
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const meta = NOTE_TYPE_META[type]
  const rate = invoice.taxable ? Number(invoice.tax_rate) : 0
  const vat = Number(amount) > 0 ? Math.round(Number(amount) * rate) / 100 : 0
  const line = lines.find((item) => item.id === lineId)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (!(Number(amount) > 0)) missing.amount = t('أدخل المبلغ')
    if (!reason.trim()) missing.reason = t('اكتب السبب')
    if (Object.keys(missing).length) return setErrors(missing)
    add.mutate(
      { id: invoice.id, data: { type, amount: Number(amount), note_date: date, reason: reason.trim(), purchase_invoice_line_id: lineId } },
      { onSuccess: onClose, onError: (error: unknown) => setErrors(fieldErrors(error)) },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{meta.label} <span className="text-sm font-normal text-slate-500">({meta.formal})</span></DialogTitle>
            <DialogDescription>{meta.hint} — {t('على الفاتورة')} {invoice.number}</DialogDescription>
          </DialogHeader>
          {lines.length > 1 ? (
            <div className="space-y-2">
              <Label htmlFor="pnote-line">{t('على أي بند؟')}</Label>
              <select id="pnote-line" className="input w-full" value={lineId ?? ''} onChange={(event) => setLineId(Number(event.target.value))}>
                {lines.map((item, index) => (
                  <option key={item.id} value={item.id}>{index + 1}. {item.description}</option>
                ))}
              </select>
              {line?.expense_account ? (
                <p className="text-xs text-slate-500">{t('حساب الصرف')}: {line.expense_account.code} {localizedName(line.expense_account)}</p>
              ) : null}
              {errors.purchase_invoice_line_id ? <p className="text-sm text-red-500">{errors.purchase_invoice_line_id}</p> : null}
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="pnote-amount">{t('المبلغ قبل الضريبة')} <span className="text-red-500">*</span></Label>
            <NumberInput id="pnote-amount" value={amount} onValueChange={setAmount} unit={t('ر.س')} className="pr-12" />
            {type === 'reduction' && invoice.balance_subtotal ? (
              <p className="text-xs text-slate-500">{t('المتبقي من الفاتورة قبل الضريبة')}: <span dir="ltr" className="font-mono">{formatMoney(invoice.balance_subtotal)}</span></p>
            ) : null}
            {rate > 0 && vat > 0 ? (
              <p className="text-xs text-slate-500">
                + {t('ضريبة')} {rate}% = <span dir="ltr" className="font-mono">{formatMoney(vat.toFixed(2))}</span> · {t('الإجمالي')}{' '}
                <span dir="ltr" className="font-mono font-semibold">{formatMoney((Number(amount) + vat).toFixed(2))}</span>
              </p>
            ) : null}
            {errors.amount ? <p className="text-sm text-red-500">{errors.amount}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="pnote-date">{t('التاريخ')} <span className="text-red-500">*</span></Label>
            <Input id="pnote-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
            {errors.note_date ? <p className="text-sm text-red-500">{errors.note_date}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="pnote-reason">{t('السبب')} <span className="text-red-500">*</span></Label>
            <textarea id="pnote-reason" className="input min-h-[56px] w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
            {errors.reason ? <p className="text-sm text-red-500">{errors.reason}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('إلغاء')}</Button>
            <Button type="submit" disabled={add.isPending}>
              {add.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
              {t('إصدار الإشعار')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function CancelDialog({ invoice, onClose }: { invoice: PurchaseInvoice; onClose: () => void }) {
  const cancel = useCancelPurchaseInvoice()
  const [reason, setReason] = useState('')

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء الفاتورة')} {invoice.number}</DialogTitle>
          <DialogDescription>
            {t('هيتعمل إشعار تخفيض تلقائي بالمتبقي من الفاتورة، ورحلات الناقل ترجع متاحة للفوترة.')}{' '}
            <span dir="ltr" className="font-mono font-semibold">{formatMoney(invoice.balance_total)}</span>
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
function DetailsDialog({ invoice, onClose }: { invoice: PurchaseInvoice; onClose: () => void }) {
  const update = useUpdatePurchaseInvoiceDetails()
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
            <DialogDescription>{t('البيانات دي مش بتغيّر القيد. المبالغ والبنود والتواريخ اللي بتأثر على القيد بتتغير بإشعار.')}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pdet-number">{t('رقم فاتورة المورد')}</Label>
              <Input id="pdet-number" value={number} onChange={(event) => setNumber(event.target.value)} />
              {errors.supplier_invoice_number ? <p className="text-sm text-red-500">{errors.supplier_invoice_number}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="pdet-sdate">{t('تاريخ فاتورة المورد')}</Label>
              <Input id="pdet-sdate" type="date" value={supplierDate} onChange={(event) => setSupplierDate(event.target.value)} />
              {errors.supplier_invoice_date ? <p className="text-sm text-red-500">{errors.supplier_invoice_date}</p> : null}
            </div>
          </div>
          {credit ? (
            <div className="space-y-2">
              <Label htmlFor="pdet-due">{t('تاريخ الاستحقاق')}</Label>
              <Input id="pdet-due" type="date" min={invoice.invoice_date} value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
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
