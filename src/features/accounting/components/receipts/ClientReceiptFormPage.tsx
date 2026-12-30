import { formatDate } from '@/lib/formatDate'
import { useMemo, useState } from 'react'
import { formatAmount } from '../shared/formatAmount'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, FileCheck2, HandCoins, Landmark, Loader2, PiggyBank, ReceiptText, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'

import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { localizedName } from '@/i18n/locale'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { useClientReceipt, useOpenClientInvoices, useSaveClientReceipt } from '../../hooks/useClientReceipts'
import type { ClientReceipt, ClientReceiptInput, ClientReceiptSource } from '../../types/clientReceipt.type'
import { DEPOSIT_SIDES, RECEIPT_SIDES } from '../../constants/documentSides'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { useYardChoice } from '../../hooks/useYardAccounting'
import { CashAccountField, YardField } from '../yard-accounts/YardFields'
import { GeneralReceiptForm } from '../generalReceipts/GeneralReceiptForm'
import { GENERAL_RECEIPT_TYPE_LABELS, useAllowedGeneralReceiptTypes } from '../generalReceipts/generalReceiptTypes'
import type { GeneralReceiptType } from '../../types/generalReceipt.type'
import { fieldErrors, fromCents, toCents, today } from '../expenses/expenseFormUtils'
import { ClientDepositForm } from '../deposits/ClientDepositForm'
import { ClientSearchSelect } from '../shared/ClientSearchSelect'

const GENERAL_LIST = '/accounting/client-receipts?tab=general'
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp'

type ReceiptKind = 'client' | 'deposit' | GeneralReceiptType

/**
 * New receipt (optionally ?client_id=&invoice_id= from an invoice) or edit (/:receiptId/edit).
 * A new receipt picks its type first: collecting client invoices (this form),
 * a client deposit (its own RV- document and rules), or a general receipt —
 * other income or a partner deposit — when allowed (transport only).
 */
export function ClientReceiptFormPage({ side = 'transport' }: { side?: InvoiceSide }) {
  const list = RECEIPT_SIDES[side].path
  const params = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editId = params.receiptId ? Number(params.receiptId) : null
  const { data: receipt, isLoading } = useClientReceipt(editId, side)
  const general = useAllowedGeneralReceiptTypes()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const kinds: ReceiptKind[] = [
    ...(hasPermission(RECEIPT_SIDES[side].store) ? (['client'] as const) : []),
    ...(hasPermission(DEPOSIT_SIDES[side].store) ? (['deposit'] as const) : []),
    ...(side === 'transport' ? general : []),
  ]
  const asked = searchParams.get('kind') as ReceiptKind | null
  const [kind, setKind] = useState<ReceiptKind>(editId ? 'client' : asked && kinds.includes(asked) ? asked : (kinds[0] ?? 'client'))

  if (editId && (isLoading || !receipt)) {
    return (
      <TransportListPageLayout>
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      </TransportListPageLayout>
    )
  }

  const chooser = !editId && kinds.length > 1 ? <ReceiptKindChoice value={kind} kinds={kinds} onChange={setKind} /> : null

  if (kind !== 'client') {
    const deposit = kind === 'deposit'
    const depositsList = `${list}?tab=deposits`
    return (
      <TransportListPageLayout contentClassName="space-y-4">
        <ReceiptHeader
          back={deposit ? depositsList : GENERAL_LIST}
          backLabel={side === 'yards' ? t('سندات قبض الساحات') : t('سندات القبض')}
          title={deposit ? t('سند قبض أمانة') : t('سند قبض جديد')}
          hint={null}
        />
        {chooser}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            {deposit ? (
              <ClientDepositForm side={side} deposit={null} onDone={() => navigate(depositsList)} />
            ) : (
              <GeneralReceiptForm key={kind} type={kind} onDone={() => navigate(GENERAL_LIST)} onCancel={() => navigate(GENERAL_LIST)} />
            )}
          </section>
          <KindNote kind={kind} side={side} />
        </div>
      </TransportListPageLayout>
    )
  }

  return <ClientReceiptForm key={receipt?.id ?? 'new'} side={side} receipt={receipt ?? null} chooser={chooser} />
}

/** The page title: back link, icon and the journal line. */
function ReceiptHeader({ back, backLabel, title, hint }: { back: string; backLabel: string; title: string; hint: string | null }) {
  return (
    <div className="space-y-1">
      <Link to={back} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
        <ArrowRight className="h-4 w-4 ltr:rotate-180" />
        {backLabel}
      </Link>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <ReceiptText className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{title}</h1>
          {hint ? <p className="text-sm text-slate-500">{hint}</p> : null}
        </div>
      </div>
    </div>
  )
}

/** Each receipt type: its icon, colour, one line on what it is for, and its journal entry. */
const KINDS: Record<ReceiptKind, { icon: LucideIcon; tone: string; label: string; help: string; debit: string; credit: string }> = {
  client: { icon: FileCheck2, tone: 'bg-emerald-50 text-emerald-700', label: 'تحصيل فواتير عميل', help: 'سداد فواتير العميل المستحقة', debit: 'الخزينة أو البنك', credit: 'العملاء' },
  deposit: { icon: PiggyBank, tone: 'bg-violet-50 text-violet-700', label: 'أمانة عميل', help: 'مبلغ مقدم يُخصم من فواتيره القادمة', debit: 'الخزينة أو البنك', credit: 'أمانات العملاء' },
  other_income: { icon: HandCoins, tone: 'bg-amber-50 text-amber-700', label: GENERAL_RECEIPT_TYPE_LABELS.other_income, help: 'دخل من خارج فواتير العملاء', debit: 'الخزينة أو البنك', credit: 'حساب الإيراد' },
  partner_deposit: { icon: Landmark, tone: 'bg-sky-50 text-sky-700', label: GENERAL_RECEIPT_TYPE_LABELS.partner_deposit, help: 'مبلغ يودعه شريك في الشركة', debit: 'الخزينة أو البنك', credit: 'جاري الشريك' },
}

/** نوع السند: كروت صغيرة، لكل نوع سطر يشرح استخدامه. */
function ReceiptKindChoice({ value, kinds, onChange }: { value: ReceiptKind; kinds: ReceiptKind[]; onChange: (kind: ReceiptKind) => void }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label={t('نوع السند')}>
      {kinds.map((kind) => {
        const meta = KINDS[kind]
        const Icon = meta.icon
        const active = value === kind
        return (
          <button
            key={kind}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={t(meta.label)}
            aria-describedby={`receipt-kind-${kind}`}
            onClick={() => onChange(kind)}
            className={cn(
              'flex items-center gap-2.5 rounded-xl border bg-white p-2.5 text-start transition-colors',
              active ? 'border-navy-600 ring-1 ring-navy-600' : 'border-slate-200 hover:border-navy-300 hover:bg-slate-50',
            )}
          >
            <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', meta.tone)}>
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className={cn('block text-sm', active ? 'font-semibold text-navy-800' : 'font-medium text-slate-700')}>{t(meta.label)}</span>
              <span id={`receipt-kind-${kind}`} className="block truncate text-xs text-slate-500">{t(meta.help)}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Beside a deposit or general receipt: the entry it posts. */
function KindNote({ kind, side }: { kind: ReceiptKind; side: InvoiceSide }) {
  const meta = side === 'yards' ? { ...KINDS[kind], credit: 'أمانات عملاء الساحات' } : KINDS[kind]
  return (
    <aside className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 xl:sticky xl:top-4" data-testid="receipt-kind-note">
      <p className="text-sm font-semibold text-slate-700">{t('القيد')}</p>
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
        <p className="flex items-center justify-between gap-2 px-3 py-2">
          <span className="text-slate-500">{t('مدين')}</span>
          <span className="font-medium text-slate-800">{t(meta.debit)}</span>
        </p>
        <p className="flex items-center justify-between gap-2 px-3 py-2">
          <span className="text-slate-500">{t('دائن')}</span>
          <span className="font-medium text-slate-800">{t(meta.credit)}</span>
        </p>
      </div>
      {kind === 'deposit' ? <p className="text-xs text-slate-500">{t('يظهر الرصيد عند تحصيل فواتير العميل، ويُرد له بسند صرف «رد أمانة عميل».')}</p> : null}
    </aside>
  )
}

const SOURCES: { value: ClientReceiptSource; label: string }[] = [
  { value: 'cash', label: 'الخزينة أو البنك' },
  { value: 'deposits', label: 'من رصيد أمانات العميل' },
]

/** The entry a receipt on invoices posts; each side has its own client accounts. */
function journalHint(side: InvoiceSide, source: ClientReceiptSource): string {
  if (side === 'yards') return source === 'deposits' ? t('مدين: أمانات عملاء الساحات — دائن: عملاء الساحات') : t('مدين: الخزينة أو البنك — دائن: عملاء الساحات')
  return source === 'deposits' ? t('مدين: أمانات العملاء — دائن: العملاء') : t('مدين: الخزينة أو البنك — دائن: العملاء')
}

function ClientReceiptForm({ side, receipt, chooser }: { side: InvoiceSide; receipt: ClientReceipt | null; chooser: React.ReactNode }) {
  const navigate = useNavigate()
  const yards = side === 'yards'
  const list = RECEIPT_SIDES[side].path
  const [searchParams] = useSearchParams()
  const presetInvoice = Number(searchParams.get('invoice_id')) || null
  const save = useSaveClientReceipt(receipt?.id ?? null, side)
  const [yardId, setYardId] = useYardChoice(yards, receipt?.yard?.id ?? (Number(searchParams.get('yard_id')) || null))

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
  const { data: open, isLoading: openLoading } = useOpenClientInvoices(clientId, receipt?.id ?? null, side, yardId)
  const invoices = useMemo(() => open?.invoices ?? [], [open])

  // From an invoice page: its remaining amount is filled in once.
  if (!prefilled && presetInvoice && invoices.length > 0) {
    const invoice = invoices.find((row) => row.id === presetInvoice)
    setPrefilled(true)
    if (invoice) setAmounts({ [invoice.id]: invoice.remaining_amount })
  }

  const totalCents = invoices.reduce((sum, invoice) => sum + toCents(amounts[invoice.id] ?? 0), 0)
  const remainingCents = invoices.reduce((sum, invoice) => sum + toCents(invoice.remaining_amount), 0)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (yards && !yardId) missing.yard_id = t('اختر الساحة')
    if (!clientId) missing.client_id = t('اختر العميل')
    if (source === 'cash' && !cashAccountId) missing.cash_account_id = t('اختر الخزينة أو البنك')
    const allocations = invoices
      .filter((invoice) => Number(amounts[invoice.id]) > 0)
      .map((invoice) => ({ client_invoice_id: invoice.id, amount: Number(amounts[invoice.id]) }))
    invoices.forEach((invoice) => {
      if (toCents(amounts[invoice.id] ?? 0) > toCents(invoice.remaining_amount)) missing[`invoice-${invoice.id}`] = `${t('أكبر من المتبقي')} (${formatAmount(invoice.remaining_amount)})`
    })
    if (allocations.length === 0) missing.allocations = t('حدد المبلغ المحصّل من فاتورة واحدة على الأقل')
    if (source === 'deposits' && open && totalCents > toCents(open.deposit_balance)) missing.source = `${t('أكبر من رصيد الأمانات')} (${formatAmount(open.deposit_balance)})`
    if (Object.keys(missing).length) {
      setErrors(missing)
      return
    }
    const data: ClientReceiptInput = {
      client_id: receipt ? undefined : (clientId as number),
      yard_id: receipt ? undefined : (yardId ?? undefined),
      receipt_date: date,
      source,
      cash_account_id: source === 'cash' ? cashAccountId : null,
      description: description.trim() || null,
      allocations,
      attachment: file,
      remove_attachment: removeAttachment && !file,
    }
    save.mutate(data, { onSuccess: () => navigate(list), onError: (error: unknown) => setErrors(fieldErrors(error)) })
  }

  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)
  const allocationError = (invoiceId: number) => {
    const index = invoices.filter((invoice) => Number(amounts[invoice.id]) > 0).findIndex((invoice) => invoice.id === invoiceId)
    return errors[`invoice-${invoiceId}`] ?? (index >= 0 ? errors[`allocations.${index}.amount`] : undefined)
  }

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <ReceiptHeader
        back={list}
        backLabel={yards ? t('سندات قبض الساحات') : t('سندات القبض')}
        title={receipt ? `${t('تعديل')} ${receipt.number}` : t('سند قبض جديد')}
        hint={journalHint(side, source)}
      />
      {chooser}

      <form onSubmit={submit} className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start" data-testid="client-receipt-form">
        {/* the client and its open invoices */}
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className={cn('grid grid-cols-1 gap-3', yards ? 'md:grid-cols-2' : 'max-w-md')}>
          {yards ? (
            <YardField
              id="cr-yard"
              fixed={receipt?.yard}
              value={yardId}
              error={errors.yard_id}
              onChange={(id) => {
                setYardId(id)
                setAmounts({})
              }}
            />
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="cr-client">{t('العميل')} <span className="text-red-500">*</span></Label>
            {receipt ? (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">{receipt.client ? localizedName(receipt.client) : '—'}</p>
            ) : (
              <ClientSearchSelect
                id="cr-client"
                activity={yards ? 'yards' : undefined}
                value={clientId}
                invalid={Boolean(errors.client_id)}
                onChange={(id) => {
                  setClientId(id)
                  setAmounts({})
                }}
              />
            )}
            {error('client_id')}
          </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>{t('الفواتير المستحقة')} <span className="text-red-500">*</span></Label>
              {invoices.length > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAmounts(Object.fromEntries(invoices.map((invoice) => [invoice.id, invoice.remaining_amount])))}
                >
                  {t('تحصيل كل المتبقي')} ({formatAmount(fromCents(remainingCents))})
                </Button>
              ) : null}
            </div>
            {yards && !yardId ? (
              <p className="rounded-lg border border-dashed border-slate-200 px-3 py-6 text-center text-sm text-slate-500">{t('اختر الساحة والعميل لعرض فواتيره المستحقة.')}</p>
            ) : !clientId ? (
              <p className="rounded-lg border border-dashed border-slate-200 px-3 py-6 text-center text-sm text-slate-500">{t('اختر العميل لعرض فواتيره المستحقة.')}</p>
            ) : openLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            ) : invoices.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 px-3 py-6 text-center text-sm text-slate-500">{t('لا توجد فواتير مستحقة على هذا العميل.')}</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-2 py-2 text-start font-medium">{t('الفاتورة')}</th>
                      <th className="px-2 py-2 text-start font-medium">{t('الصافي')}</th>
                      <th className="px-2 py-2 text-start font-medium">{t('المحصّل')}</th>
                      <th className="px-2 py-2 text-start font-medium">{t('المتبقي')}</th>
                      <th className="w-56 px-2 py-2 text-start font-medium">{t('المبلغ المحصّل الآن')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((invoice) => {
                      const taken = toCents(amounts[invoice.id] ?? 0) > 0
                      return (
                        <tr key={invoice.id} className={cn('border-t border-slate-100 align-middle', taken && 'bg-emerald-50/50')}>
                          <td className="px-2 py-1.5">
                            <span className="whitespace-nowrap font-mono font-medium text-slate-800">{invoice.number}</span>
                            <span className="block text-xs text-slate-500">
                              {formatDate(invoice.invoice_date)}
                              {invoice.shipment ? <> · <span className="font-mono">{invoice.shipment}</span></> : null}
                            </span>
                          </td>
                          <td className="px-2 py-1.5 font-mono tabular-nums" dir="ltr">{formatAmount(invoice.balance_total)}</td>
                          <td className="px-2 py-1.5 font-mono tabular-nums text-slate-500" dir="ltr">{formatAmount(invoice.collected_amount)}</td>
                          <td className="px-2 py-1.5 font-mono font-semibold tabular-nums" dir="ltr">{formatAmount(invoice.remaining_amount)}</td>
                          <td className="space-y-1 px-2 py-1.5">
                            <div className="flex min-w-44 gap-1">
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
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {error('allocations')}
            <p className="text-xs text-slate-500">{t('إذا دفع العميل أكثر من قيمة فواتيره، سجّل الزيادة في سند قبض أمانة لتُخصم من فواتيره القادمة.')}</p>
          </div>
        </section>

        {/* where the money went, the total and saving, beside the invoices on wide screens */}
        <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 xl:sticky xl:top-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-1">
            <div className="space-y-2">
              <Label htmlFor="cr-date">{t('التاريخ')} <span className="text-red-500">*</span></Label>
              <FieldInput id="cr-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
              {error('receipt_date')}
            </div>
            <div className="space-y-2">
              <Label>{t('استُلم في')} <span className="text-red-500">*</span></Label>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1" role="radiogroup" aria-label={t('استُلم في')}>
                {SOURCES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={source === option.value}
                    onClick={() => setSource(option.value)}
                    className={cn(
                      'rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
                      source === option.value ? 'bg-white text-navy-700 shadow-sm' : 'text-slate-600 hover:text-navy-700',
                    )}
                  >
                    {t(option.label)}
                  </button>
                ))}
              </div>
              {source === 'deposits' && open ? (
                <p className="text-sm text-slate-600" data-testid="receipt-deposit-balance">
                  {t('رصيد الأمانات')}: <span dir="ltr" className="font-mono font-semibold">{formatAmount(open.deposit_balance)}</span>
                </p>
              ) : null}
              {error('source')}
            </div>
            {source === 'cash' ? (
              <div className="space-y-2 md:col-span-2 xl:col-span-1">
                <Label htmlFor="cr-cash">{t('الخزينة / البنك')} <span className="text-red-500">*</span></Label>
                <CashAccountField side={side} yardId={yardId} id="cr-cash" value={cashAccountId} onChange={setCashAccountId} />
                {error('cash_account_id')}
              </div>
            ) : null}
          </div>

          <div className="rounded-lg bg-navy-800 px-3 py-2.5 text-white">
            <p className="flex items-center justify-between gap-2">
              <span className="text-sm">{t('إجمالي السند')}</span>
              <span dir="ltr" className="font-mono text-lg font-bold tabular-nums">{formatAmount(fromCents(totalCents))}</span>
            </p>
            {clientId && invoices.length > 0 ? (
              <p className="text-xs text-navy-100">
                {t('المتبقي على العميل')}: <span dir="ltr" className="font-mono">{formatAmount(fromCents(remainingCents))}</span>
              </p>
            ) : null}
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
            <FieldInput id="cr-file" type="file" accept={ACCEPT} onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
            {error('attachment')}
          </div>
          <div className="flex gap-2 [&>button]:flex-1">
            <Button type="button" variant="outline" onClick={() => navigate(list)}>{t('إلغاء')}</Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
              {t('حفظ السند')}
            </Button>
          </div>
        </aside>
      </form>
    </TransportListPageLayout>
  )
}
