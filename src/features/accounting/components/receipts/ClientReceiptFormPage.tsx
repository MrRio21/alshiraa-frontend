import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useClientReceipt, useOpenClientInvoices, useSaveClientReceipt } from '../../hooks/useClientReceipts'
import type { ClientReceipt, ClientReceiptInput, ClientReceiptSource } from '../../types/clientReceipt.type'
import { PAYMENT_SOURCE_KINDS } from '../../types/account.type'
import { AccountSelect } from '../expenses/AccountSelect'
import { GeneralReceiptForm } from '../generalReceipts/GeneralReceiptForm'
import { GENERAL_RECEIPT_TYPE_LABELS, useAllowedGeneralReceiptTypes } from '../generalReceipts/generalReceiptTypes'
import type { GeneralReceiptType } from '../../types/generalReceipt.type'
import { fieldErrors, fromCents, toCents, today } from '../expenses/expenseFormUtils'

const LIST = '/accounting/client-receipts'
const GENERAL_LIST = '/accounting/general-receipts'
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp'

type ReceiptKind = 'client' | GeneralReceiptType

/**
 * New receipt (optionally ?client_id=&invoice_id= from an invoice) or edit (/:receiptId/edit).
 * A new receipt picks its type first: collecting client invoices (this form),
 * or a general receipt — other income or a partner deposit — when allowed.
 */
export function ClientReceiptFormPage() {
  const params = useParams()
  const navigate = useNavigate()
  const editId = params.receiptId ? Number(params.receiptId) : null
  const { data: receipt, isLoading } = useClientReceipt(editId)
  const allowed = useAllowedGeneralReceiptTypes()
  const [kind, setKind] = useState<ReceiptKind>('client')

  if (editId && (isLoading || !receipt)) {
    return (
      <TransportListPageLayout>
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      </TransportListPageLayout>
    )
  }

  const chooser = !editId && allowed.length > 0 ? <ReceiptKindChoice value={kind} allowed={allowed} onChange={setKind} /> : null

  if (kind !== 'client') {
    return (
      <TransportListPageLayout contentClassName="space-y-6">
        <div className="space-y-1">
          <Link to={GENERAL_LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
            <ArrowRight className="h-4 w-4" />
            {t('سندات القبض العامة')}
          </Link>
          <h1 className="text-xl font-bold text-slate-800">{t('سند قبض جديد')}</h1>
        </div>
        {chooser}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <GeneralReceiptForm key={kind} type={kind} onDone={() => navigate(GENERAL_LIST)} onCancel={() => navigate(LIST)} />
        </div>
      </TransportListPageLayout>
    )
  }

  return <ClientReceiptForm key={receipt?.id ?? 'new'} receipt={receipt ?? null} chooser={chooser} />
}

/** نوع السند: تحصيل فواتير عميل، أو إيراد آخر، أو إيداع شريك. */
function ReceiptKindChoice({ value, allowed, onChange }: { value: ReceiptKind; allowed: GeneralReceiptType[]; onChange: (kind: ReceiptKind) => void }) {
  const kinds: ReceiptKind[] = ['client', ...allowed]
  const label = (kind: ReceiptKind) => (kind === 'client' ? t('تحصيل فواتير عميل') : t(GENERAL_RECEIPT_TYPE_LABELS[kind]))
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4" role="radiogroup" aria-label={t('نوع السند')}>
      <Label>{t('نوع السند')}</Label>
      <div className="flex flex-wrap gap-2">
        {kinds.map((kind) => (
          <button
            key={kind}
            type="button"
            role="radio"
            aria-checked={value === kind}
            onClick={() => onChange(kind)}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-sm',
              value === kind ? 'border-navy-600 bg-navy-50 font-medium text-navy-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50',
            )}
          >
            {label(kind)}
          </button>
        ))}
      </div>
    </div>
  )
}

function ClientReceiptForm({ receipt, chooser }: { receipt: ClientReceipt | null; chooser: React.ReactNode }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const presetInvoice = Number(searchParams.get('invoice_id')) || null
  const save = useSaveClientReceipt(receipt?.id ?? null)

  const [clientId, setClientId] = useState<number | null>(receipt?.client_id ?? (Number(searchParams.get('client_id')) || null))
  const [date, setDate] = useState(receipt?.receipt_date ?? today())
  const [source, setSource] = useState<ClientReceiptSource>(receipt?.source ?? 'cash')
  const [cashAccountId, setCashAccountId] = useState<number | null>(receipt?.cash_account?.id ?? null)
  const [description, setDescription] = useState(receipt?.description ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [removeAttachment, setRemoveAttachment] = useState(false)
  // invoice id => amount typed (strings, as typed)
  const [amounts, setAmounts] = useState<Record<number, string>>(() =>
    Object.fromEntries((receipt?.allocations ?? []).map((allocation) => [allocation.client_invoice_id, allocation.amount])),
  )
  const [prefilled, setPrefilled] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { data: open, isLoading: openLoading } = useOpenClientInvoices(clientId, receipt?.id ?? null)
  const invoices = useMemo(() => open?.invoices ?? [], [open])

  // From an invoice page: its remaining amount is filled in once.
  if (!prefilled && presetInvoice && invoices.length > 0) {
    const invoice = invoices.find((row) => row.id === presetInvoice)
    setPrefilled(true)
    if (invoice) setAmounts({ [invoice.id]: invoice.remaining_amount })
  }

  const totalCents = invoices.reduce((sum, invoice) => sum + toCents(amounts[invoice.id] ?? 0), 0)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (!clientId) missing.client_id = t('اختر العميل')
    if (source === 'cash' && !cashAccountId) missing.cash_account_id = t('اختر الخزينة أو البنك')
    const allocations = invoices
      .filter((invoice) => Number(amounts[invoice.id]) > 0)
      .map((invoice) => ({ client_invoice_id: invoice.id, amount: Number(amounts[invoice.id]) }))
    invoices.forEach((invoice) => {
      if (toCents(amounts[invoice.id] ?? 0) > toCents(invoice.remaining_amount)) missing[`invoice-${invoice.id}`] = `${t('أكبر من المتبقي')} (${formatMoney(invoice.remaining_amount)})`
    })
    if (allocations.length === 0) missing.allocations = t('حدد المبلغ المحصّل من فاتورة واحدة على الأقل')
    if (source === 'deposits' && open && totalCents > toCents(open.deposit_balance)) missing.source = `${t('أكبر من رصيد الأمانات')} (${formatMoney(open.deposit_balance)})`
    if (Object.keys(missing).length) {
      setErrors(missing)
      return
    }
    const data: ClientReceiptInput = {
      client_id: receipt ? undefined : (clientId as number),
      receipt_date: date,
      source,
      cash_account_id: source === 'cash' ? cashAccountId : null,
      description: description.trim() || null,
      allocations,
      attachment: file,
      remove_attachment: removeAttachment && !file,
    }
    save.mutate(data, { onSuccess: () => navigate(LIST), onError: (error: unknown) => setErrors(fieldErrors(error)) })
  }

  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)
  const allocationError = (invoiceId: number) => {
    const index = invoices.filter((invoice) => Number(amounts[invoice.id]) > 0).findIndex((invoice) => invoice.id === invoiceId)
    return errors[`invoice-${invoiceId}`] ?? (index >= 0 ? errors[`allocations.${index}.amount`] : undefined)
  }

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="space-y-1">
        <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4" />
          {t('سندات القبض')}
        </Link>
        <h1 className="text-xl font-bold text-slate-800">{receipt ? `${t('تعديل')} ${receipt.number}` : t('سند قبض جديد')}</h1>
        <p className="text-sm text-slate-500">
          {source === 'deposits' ? t('مدين: أمانات العملاء — دائن: العملاء') : t('مدين: الخزينة أو البنك — دائن: العملاء')}
        </p>
      </div>
      {chooser}

      <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5" data-testid="client-receipt-form">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-2">
            <Label>{t('العميل')} <span className="text-red-500">*</span></Label>
            {receipt ? (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">{receipt.client ? localizedName(receipt.client) : '—'}</p>
            ) : (
              <ClientSelect
                value={clientId}
                onChange={(id) => {
                  setClientId(id)
                  setAmounts({})
                }}
              />
            )}
            {error('client_id')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cr-date">{t('التاريخ')} <span className="text-red-500">*</span></Label>
            <Input id="cr-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
            {error('receipt_date')}
          </div>
          <div className="space-y-2">
            <Label>{t('استُلم في')} <span className="text-red-500">*</span></Label>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-1.5">
                <input type="radio" name="cr-source" checked={source === 'cash'} onChange={() => setSource('cash')} />
                {t('الخزينة أو البنك')}
              </label>
              <label className="flex items-center gap-1.5">
                <input type="radio" name="cr-source" checked={source === 'deposits'} onChange={() => setSource('deposits')} />
                {t('من رصيد أمانات العميل')}
              </label>
            </div>
            {source === 'deposits' && open ? (
              <p className="text-sm text-slate-600" data-testid="receipt-deposit-balance">
                {t('رصيد الأمانات')}: <span dir="ltr" className="font-mono font-semibold">{formatMoney(open.deposit_balance)}</span>
              </p>
            ) : null}
            {error('source')}
          </div>
          {source === 'cash' ? (
            <div className="space-y-2">
              <Label htmlFor="cr-cash">{t('الخزينة / البنك')} <span className="text-red-500">*</span></Label>
              <AccountSelect id="cr-cash" kinds={PAYMENT_SOURCE_KINDS} value={cashAccountId} onChange={setCashAccountId} />
              {error('cash_account_id')}
            </div>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label>{t('الفواتير')} <span className="text-red-500">*</span></Label>
          {!clientId ? (
            <p className="text-sm text-slate-500">{t('اختر العميل لعرض فواتيره المستحقة.')}</p>
          ) : openLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          ) : invoices.length === 0 ? (
            <p className="text-sm text-slate-500">{t('لا توجد فواتير مستحقة على هذا العميل.')}</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-2 text-start">{t('الفاتورة')}</th>
                    <th className="p-2 text-start">{t('الشحنة')}</th>
                    <th className="p-2 text-start">{t('الصافي')}</th>
                    <th className="p-2 text-start">{t('المحصّل')}</th>
                    <th className="p-2 text-start">{t('المتبقي')}</th>
                    <th className="w-56 p-2 text-start">{t('المبلغ المحصّل الآن')}</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((invoice) => (
                    <tr key={invoice.id} className="border-t border-slate-100 align-middle">
                      <td className="p-2">
                        <span className="font-mono font-medium">{invoice.number}</span>
                        <span className="block text-xs text-slate-500">{invoice.invoice_date}</span>
                      </td>
                      <td className="p-2 font-mono text-xs">{invoice.shipment ?? '—'}</td>
                      <td className="p-2 font-mono" dir="ltr">{formatMoney(invoice.balance_total)}</td>
                      <td className="p-2 font-mono" dir="ltr">{formatMoney(invoice.collected_amount)}</td>
                      <td className="p-2 font-mono font-semibold" dir="ltr">{formatMoney(invoice.remaining_amount)}</td>
                      <td className="space-y-1 p-2">
                        <div className="flex gap-1">
                          <NumberInput
                            aria-label={`${t('المبلغ على')} ${invoice.number}`}
                            value={amounts[invoice.id] ?? ''}
                            onValueChange={(value) => setAmounts((current) => ({ ...current, [invoice.id]: value }))}
                            className={cn(allocationError(invoice.id) && 'border-red-400')}
                          />
                          <Button type="button" variant="outline" size="sm" onClick={() => setAmounts((current) => ({ ...current, [invoice.id]: invoice.remaining_amount }))}>
                            {t('الكل')}
                          </Button>
                        </div>
                        {allocationError(invoice.id) ? <p className="text-xs text-red-500">{allocationError(invoice.id)}</p> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {error('allocations')}
          <p className="text-sm text-slate-600">
            {t('إجمالي السند')}: <span dir="ltr" className="font-mono text-base font-bold text-slate-800">{formatMoney(fromCents(totalCents))}</span>
          </p>
          <p className="text-xs text-slate-500">{t('إذا دفع العميل أكثر من قيمة فواتيره، سجّل الزيادة في سند قبض أمانة لتُخصم من فواتيره القادمة.')}</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="cr-description">{t('البيان')}</Label>
          <textarea id="cr-description" className="input min-h-[56px] w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
          {error('description')}
        </div>
        <div className="space-y-2">
          <Label htmlFor="cr-file">{t('المرفق (اختياري)')}</Label>
          {receipt?.has_attachment && !file ? (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={removeAttachment} onChange={(event) => setRemoveAttachment(event.target.checked)} />
              {t('حذف المرفق الحالي')} ({receipt.attachment_name})
            </label>
          ) : null}
          <Input id="cr-file" type="file" accept={ACCEPT} onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          {error('attachment')}
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => navigate(LIST)}>{t('إلغاء')}</Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {t('حفظ السند')}
          </Button>
        </div>
      </form>
    </TransportListPageLayout>
  )
}
