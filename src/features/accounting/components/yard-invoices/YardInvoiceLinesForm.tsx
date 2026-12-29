import { formatDate } from '@/lib/formatDate'
import { Fragment, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, Loader2, LogOut, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { SelectField } from '@/components/ui/select-field'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { openBlobInNewTab } from '@/lib/authorizedDownload'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { INVOICE_SIDES } from '../../constants/invoiceSides'
import { useIssueYardInvoice, usePreviewYardInvoice } from '../../hooks/useYardInvoices'
import type { AccountOption } from '../../types/account.type'
import type { ClientInvoice } from '../../types/clientInvoice.type'
import type { BillableYardExit, BillableYardExits, YardExitCharge, YardInvoiceInput, YardInvoicePayment } from '../../types/yardInvoice.type'
import { addDays, fieldErrors, fromCents, toCents, today } from '../expenses/expenseFormUtils'
import { formatAmount } from '../shared/formatAmount'

const chargeId = (exit: BillableYardExit, charge: YardExitCharge) => `${exit.id}|${charge.key}`

interface YardInvoiceLinesFormProps {
  billable: BillableYardExits
  cashAccounts: AccountOption[]
  /** Offers to confirm the exit together with the invoice. */
  canConfirmExit?: boolean
  /** Instead of opening the invoice. */
  onIssued?: (invoice: ClientInvoice, confirmed: boolean) => void
}

/**
 * The exits with their calculated prices (which may be raised, never lowered),
 * the total, and for a cash client how the whole of it was received.
 */
export function YardInvoiceLinesForm({ billable, cashAccounts, canConfirmExit = false, onIssued }: YardInvoiceLinesFormProps) {
  const navigate = useNavigate()
  const preview = usePreviewYardInvoice()
  const issue = useIssueYardInvoice()
  const isCash = billable.credit_days === 0
  const [excluded, setExcluded] = useState<number[]>([])
  const [prices, setPrices] = useState<Record<string, string>>({})
  const [date, setDate] = useState(today())
  const [notes, setNotes] = useState('')
  // Who may let a container leave unpaid may issue its invoice first; an unregistered person always pays.
  const canPayLater = useAuthStore((state) => state.hasPermission('yard-exits.release-unpaid')) && isCash && !billable.customer
  const [source, setSource] = useState<YardInvoicePayment['source'] | 'later'>('cash')
  const [accountId, setAccountId] = useState<number | null>(cashAccounts.length === 1 ? cashAccounts[0].id : null)
  const [received, setReceived] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sentPrices, setSentPrices] = useState<string[]>([])

  const exits = billable.exits.filter((exit) => !excluded.includes(exit.id))
  const priceOf = (exit: BillableYardExit, charge: YardExitCharge) => prices[chargeId(exit, charge)] ?? charge.price
  const lineCents = (exit: BillableYardExit, charge: YardExitCharge) => Math.round(toCents(priceOf(exit, charge)) * Number(charge.quantity))

  const subtotal = exits.reduce((sum, exit) => sum + exit.charges.reduce((exitSum, charge) => exitSum + lineCents(exit, charge), 0), 0)
  const rate = Number(billable.tax_rate)
  const tax = Math.round((subtotal * rate) / 100)
  const total = subtotal + tax
  const deposits = toCents(billable.deposit_balance)
  const depositsCover = total > 0 && deposits >= total
  const paysLater = canPayLater && source === 'later'
  const paySource = source === 'deposits' && depositsCover ? 'deposits' : 'cash'
  const lastExit = useMemo(
    () => billable.exits.reduce((last, exit) => (!excluded.includes(exit.id) && exit.exited_at > last ? exit.exited_at : last), ''),
    [billable.exits, excluded],
  )

  /** The payload, or null with the errors shown. A preview does not need the payment. */
  const build = (withPayment: boolean): YardInvoiceInput | null => {
    const found: Record<string, string> = {}
    const raised: YardInvoiceInput['prices'] = []
    for (const exit of exits) {
      for (const charge of exit.charges) {
        const price = priceOf(exit, charge)
        if (toCents(price) < toCents(charge.price)) found[chargeId(exit, charge)] = `${t('السعر لا يقل عن')} ${formatAmount(charge.price)}`
        else if (toCents(price) > toCents(charge.price)) raised.push({ yard_exit_id: exit.id, key: charge.key, unit_price: price })
      }
    }
    if (exits.length === 0) found.exit_ids = t('اختر حاوية واحدة على الأقل')
    else if (subtotal <= 0) found.exit_ids = t('إجمالي الفاتورة صفر؛ اكتب سعراً لبند واحد على الأقل')
    if (!date || date < lastExit) found.invoice_date = `${t('تاريخ الفاتورة لا يكون قبل آخر خروج')} (${lastExit})`
    if (withPayment && isCash && !paysLater) {
      if (paySource === 'cash' && !accountId) found['payment.cash_account_id'] = t('اختر الخزنة أو البنك')
      if (received === '') found['payment.received_amount'] = t('اكتب المبلغ المستلم للتأكيد')
      else if (toCents(received) !== total) found['payment.received_amount'] = `${t('المبلغ المستلم يجب أن يساوي إجمالي الفاتورة')} (${formatAmount(fromCents(total))})`
    }
    setErrors(found)
    if (Object.keys(found).length > 0) return null

    setSentPrices(raised.map((row) => `${row.yard_exit_id}|${row.key}`))
    return {
      client_id: billable.client.id,
      yard_id: billable.yard.id,
      invoice_date: date,
      notes: notes.trim() || null,
      exit_ids: exits.map((exit) => exit.id),
      prices: raised,
      ...(withPayment && isCash
        ? { payment: paysLater ? { later: true as const } : { source: paySource, cash_account_id: paySource === 'cash' ? accountId : null, received_amount: received } }
        : {}),
    }
  }

  const onPreview = () => {
    const data = build(false)
    if (!data) return
    preview.mutate(data, { onSuccess: openBlobInNewTab, onError: (error: unknown) => setErrors(fieldErrors(error)) })
  }

  const onIssue = (confirmExit: boolean) => {
    const data = build(true)
    if (!data) return
    const question = confirmExit
      ? t('ستصدر الفاتورة ويُؤكد خروج الحاوية ويُخلى مكانها. بعد الإصدار لا تُعدَّل الفاتورة ولا بيانات الخروج. هل تود المتابعة؟')
      : t('بعد الإصدار لا تُعدَّل الفاتورة ولا بيانات خروج حاوياتها؛ أي تغيير يكون بإشعار. إصدار الفاتورة؟')
    if (!confirm(question)) return
    issue.mutate(confirmExit ? { ...data, confirm_exit: true } : data, {
      onSuccess: (invoice) => (onIssued ? onIssued(invoice, confirmExit) : navigate(`${INVOICE_SIDES.yards.path}/${invoice.id}`)),
      onError: (error: unknown) => setErrors(fieldErrors(error)),
    })
  }

  const errorText = (...keys: string[]) => {
    const message = keys.map((key) => errors[key]).find(Boolean)
    return message ? <p className="text-sm text-red-500">{message}</p> : null
  }
  const priceError = (id: string) => errors[id] ?? errors[`prices.${sentPrices.indexOf(id)}.unit_price`]
  // Before payment a container leaves only with a reason, asked for after the invoice.
  const offersConfirm = canConfirmExit && !paysLater
  const busy = preview.isPending || issue.isPending

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
      <section className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold text-slate-800">
            <span className="rounded-full bg-navy-50 px-2 py-0.5 text-xs font-medium tabular-nums text-navy-700">{exits.length} / {billable.exits.length}</span>
            {t('الحاويات المسجل خروجها')}
          </h2>
          <p className="text-xs text-slate-500">{t('السعر المحسوب يمكن زيادته ولا يمكن تقليله.')}</p>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-sm" data-testid="yard-invoice-lines">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-2 text-start font-medium">{t('البند')}</th>
                <th className="w-16 p-2 text-start font-medium">{t('الكمية')}</th>
                <th className="w-36 p-2 text-start font-medium">{t('سعر الوحدة')}</th>
                <th className="w-28 p-2 text-start font-medium">{t('الإجمالي')}</th>
              </tr>
            </thead>
            <tbody>
              {billable.exits.map((exit) => {
                const selected = !excluded.includes(exit.id)
                return (
                  <Fragment key={exit.id}>
                    <tr className="border-t border-slate-200 bg-slate-50/60">
                      <td colSpan={4} className="p-2">
                        <label className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <input
                            type="checkbox"
                            aria-label={exit.container ?? exit.entry_number}
                            checked={selected}
                            onChange={() => setExcluded((current) => (selected ? [...current, exit.id] : current.filter((id) => id !== exit.id)))}
                          />
                          <span className="font-mono font-semibold text-slate-800">{exit.container ?? exit.entry_number}</span>
                          {exit.container ? <span className="font-mono text-xs text-slate-500">{exit.entry_number}</span> : null}
                          <span className="text-xs tabular-nums text-slate-500">
                            {t('دخول')} {formatDate(exit.entered_at)} · {t('خروج')} {formatDate(exit.exited_at)} · {exit.storage_days} {t('يوم')}
                          </span>
                        </label>
                      </td>
                    </tr>
                    {selected
                      ? exit.charges.map((charge) => {
                          const id = chargeId(exit, charge)
                          const price = priceOf(exit, charge)
                          const message = priceError(id)
                          return (
                            <tr key={id} className="border-t border-slate-100">
                              <td className="p-2 ps-8 text-slate-700">{charge.description}</td>
                              <td className="p-2 font-mono tabular-nums">{Number(charge.quantity)}</td>
                              <td className="space-y-1 p-2">
                                <NumberInput
                                  aria-label={`${t('سعر')} ${charge.description}`}
                                  value={price}
                                  onValueChange={(value) => setPrices((current) => ({ ...current, [id]: value }))}
                                />
                                {toCents(price) > toCents(charge.price) ? <p className="text-xs text-sky-700">{t('زيادة على')} {formatAmount(charge.price)}</p> : null}
                                {message ? <p className="text-xs text-red-500">{message}</p> : null}
                              </td>
                              <td className="p-2 font-mono tabular-nums"><span dir="ltr">{formatAmount(fromCents(lineCents(exit, charge)))}</span></td>
                            </tr>
                          )
                        })
                      : null}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
        {errorText('exit_ids')}
      </section>

      <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 xl:sticky xl:top-4">
        <div>
          <p className="font-semibold text-slate-800">{localizedName(billable.client)}</p>
          <p className="text-xs text-slate-500" data-testid="yi-terms">
            {isCash ? (paysLater ? t('عميل نقدي: تُصدر الفاتورة ويبقى مبلغها مستحقًا') : t('عميل نقدي: تُسدد الفاتورة كاملة مع الإصدار')) : `${t('آجل')} · ${t('تستحق في')} ${date ? addDays(date, billable.credit_days) : '—'}`}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-1">
          <div className="space-y-2">
            <Label htmlFor="yi-date">{t('تاريخ الفاتورة')} <span className="text-red-500">*</span></Label>
            <FieldInput id="yi-date" type="date" min={lastExit || undefined} max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
            {errorText('invoice_date')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="yi-notes">{t('ملاحظات (تظهر على الفاتورة)')}</Label>
            <FieldInput id="yi-notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
        </div>

        <dl className="overflow-hidden rounded-lg border border-slate-200 text-sm" data-testid="yi-totals">
          <TotalRow label={t('الإجمالي قبل الضريبة')} cents={subtotal} />
          <TotalRow label={`${t('ضريبة القيمة المضافة')} (${rate}%)`} cents={tax} />
          <TotalRow label={t('الإجمالي شامل الضريبة')} cents={total} strong />
        </dl>

        {isCash ? (
          <fieldset className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 pt-1">
            <legend className="px-1 text-sm font-semibold text-emerald-900">{t('السداد')}</legend>
            {deposits > 0 || canPayLater ? (
              <div className="space-y-1.5 text-sm">
                <label className="flex items-center gap-2">
                  <input type="radio" name="yi-source" checked={!paysLater && paySource === 'cash'} onChange={() => setSource('cash')} />
                  {t('خزنة أو بنك')}
                </label>
                {deposits > 0 ? <label className={cn('flex items-start gap-2', !depositsCover && 'text-slate-400')}>
                  <input type="radio" name="yi-source" className="mt-1" checked={paySource === 'deposits'} disabled={!depositsCover} onChange={() => setSource('deposits')} />
                  <span>
                    {t('من أمانة العميل في الساحة')} (<span dir="ltr" className="font-mono">{formatAmount(billable.deposit_balance)}</span>)
                    {!depositsCover ? <span className="block text-xs">{t('الرصيد لا يغطي الفاتورة كاملة')}</span> : null}
                  </span>
                </label> : null}
                {canPayLater ? (
                  <label className="flex items-start gap-2">
                    <input type="radio" name="yi-source" className="mt-1" checked={paysLater} onChange={() => setSource('later')} />
                    <span>
                      {t('يُسدد لاحقًا')}
                      <span className="block text-xs text-slate-500">{t('لا تخرج الحاوية قبل السداد إلا بموافقتك وبسبب.')}</span>
                    </span>
                  </label>
                ) : null}
              </div>
            ) : null}
            {!paysLater && paySource === 'cash' ? (
              cashAccounts.length === 0 ? (
                <p className="text-sm text-amber-800">{t('لا توجد خزنة أو بنك للساحات. من دليل الحسابات عدّل الخزنة أو البنك واختر «الساحات».')}</p>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="yi-account">{t('استُلم في')} <span className="text-red-500">*</span></Label>
                  <SelectField
                    id="yi-account"
                    options={cashAccounts.map((account) => ({ value: account.id, label: account.name, hint: account.code }))}
                    value={accountId}
                    placeholder={t('اختر الخزنة أو البنك')}
                    onChange={setAccountId}
                  />
                </div>
              )
            ) : null}
            {errorText('payment.cash_account_id', 'cash_account_id', 'payment.source', 'payment.later', 'source')}
            {paysLater ? null : <div className="space-y-2">
              <Label htmlFor="yi-received">{paySource === 'deposits' ? t('المبلغ المسدد من الأمانة') : t('المبلغ المستلم')} <span className="text-red-500">*</span></Label>
              <NumberInput id="yi-received" value={received} onValueChange={setReceived} />
              {errorText('payment.received_amount') ?? <p className="text-xs text-slate-500">{t('اكتبه للتأكيد؛ يجب أن يساوي الإجمالي شامل الضريبة')}</p>}
            </div>}
          </fieldset>
        ) : null}

        {errorText('client_id', 'yard_id', 'payment', 'prices')}
        <div className="flex flex-wrap gap-2 [&>button]:flex-1">
          <Button type="button" variant="outline" onClick={onPreview} disabled={busy}>
            {preview.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : <Eye className="ms-1 h-4 w-4" />}
            {t('معاينة')}
          </Button>
          <Button type="button" variant={offersConfirm ? 'outline' : 'default'} onClick={() => onIssue(false)} disabled={busy}>
            {issue.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : <Send className="ms-1 h-4 w-4" />}
            {t('إصدار الفاتورة')}
          </Button>
          {offersConfirm ? (
            <Button type="button" className="basis-full" onClick={() => onIssue(true)} disabled={busy}>
              {issue.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : <LogOut className="ms-1 h-4 w-4" />}
              {t('إصدار وتأكيد الخروج')}
            </Button>
          ) : null}
        </div>
      </aside>
    </div>
  )
}

function TotalRow({ label, cents, strong }: { label: string; cents: number; strong?: boolean }) {
  return (
    <div className={cn('flex items-center justify-between gap-3 px-3 py-1.5', strong ? 'bg-navy-800 py-2.5 font-bold text-white' : 'text-slate-600')}>
      <dt>{label}</dt>
      <dd dir="ltr" className={cn('font-mono tabular-nums', strong && 'text-lg')}>{formatAmount(fromCents(cents))}</dd>
    </div>
  )
}
