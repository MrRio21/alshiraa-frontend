import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { t } from '@/i18n/t'
import { useAddGeneralReceipt, useGeneralReceiptOptions } from '../../hooks/useGeneralReceipts'
import type { GeneralReceiptType } from '../../types/generalReceipt.type'
import { fromCents, toCents, today } from '../expenses/expenseFormUtils'

const CASH_KIND_LABELS: Record<string, string> = { cash_box: 'خزينة', bank: 'بنك', wallet: 'محفظة' }

const money = (value: string | number) => <span dir="ltr" className="font-mono">{formatMoney(String(value))}</span>

/**
 * The form of one general receipt type. Other income credits a revenue
 * account (optionally taxable: the amount is before VAT); a partner deposit
 * credits the partner's current account. Used in a dialog on the list page
 * and inline in «سند قبض جديد».
 */
export function GeneralReceiptForm({ type, onDone, onCancel }: { type: GeneralReceiptType; onDone: () => void; onCancel: () => void }) {
  const { data: options, isLoading } = useGeneralReceiptOptions()
  const add = useAddGeneralReceipt()
  const [date, setDate] = useState(today())
  const [cashId, setCashId] = useState<number | null>(null)
  const [creditId, setCreditId] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [taxable, setTaxable] = useState(false)
  const [payer, setPayer] = useState('')
  const [reference, setReference] = useState('')
  const [description, setDescription] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)

  if (isLoading || !options) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />

  const partner = type === 'partner_deposit'
  const credits = partner ? options.partner_accounts : options.revenue_accounts
  const withVat = !partner && taxable && options.vat_registered
  const taxCents = withVat ? Math.round((toCents(amount || 0) * Number(options.tax_rate)) / 100) : 0
  const totalCents = toCents(amount || 0) + taxCents
  const cash = options.cash_accounts.find((account) => account.id === cashId)

  const submit = () => {
    if (cashId === null || creditId === null || !Number(amount)) return
    add.mutate(
      {
        type,
        receipt_date: date,
        cash_account_id: cashId,
        credit_account_id: creditId,
        amount,
        is_taxable: withVat,
        payer_name: payer.trim() || undefined,
        reference: reference.trim() || undefined,
        description: description.trim() || undefined,
        attachment,
      },
      { onSuccess: onDone },
    )
  }

  return (
    <div className="space-y-4" data-testid="general-receipt-form">
      <p className="text-sm text-slate-500">
        {partner ? t('مدين: الخزينة أو البنك — دائن: جاري الشريك') : t('مدين: الخزينة أو البنك — دائن: حساب الإيراد')}
      </p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="gr-cash">{t('استُلم في')}</Label>
          <select id="gr-cash" className="input w-full" value={cashId ?? ''} onChange={(event) => setCashId(event.target.value ? Number(event.target.value) : null)}>
            <option value="">{t('— اختر —')}</option>
            {options.cash_accounts.map((account) => (
              <option key={account.id} value={account.id}>{account.name} ({t(CASH_KIND_LABELS[account.kind] ?? account.kind)})</option>
            ))}
          </select>
          {cash?.balance !== undefined ? <p className="text-xs text-slate-500">{t('الرصيد الحالي')}: {money(cash.balance)}</p> : null}
        </div>
        <div className="space-y-1">
          <Label htmlFor="gr-credit">{partner ? t('جاري الشريك') : t('حساب الإيراد')}</Label>
          <select id="gr-credit" className="input w-full" value={creditId ?? ''} onChange={(event) => setCreditId(event.target.value ? Number(event.target.value) : null)}>
            <option value="">{t('— اختر —')}</option>
            {credits.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.code}</option>)}
          </select>
          {credits.length === 0 ? (
            <p className="text-xs text-amber-700">{partner ? t('لا توجد حسابات جاري شركاء. أنشئ حساباً للشريك تحت «جاري الشركاء» في دليل الحسابات.') : t('لا توجد حسابات إيراد.')}</p>
          ) : null}
        </div>
        <div className="space-y-1">
          <Label htmlFor="gr-amount">{withVat ? t('المبلغ قبل الضريبة') : t('المبلغ')}</Label>
          <NumberInput id="gr-amount" value={amount} onValueChange={setAmount} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gr-date">{t('التاريخ')}</Label>
          <input id="gr-date" type="date" className="input w-full" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        {!partner && options.vat_registered ? (
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" checked={taxable} onChange={(event) => setTaxable(event.target.checked)} />
            {t('خاضع للضريبة')} <span className="text-slate-500">({Number(options.tax_rate)}%)</span>
          </label>
        ) : null}
        <div className="space-y-1">
          <Label htmlFor="gr-payer">{t('استلمنا من (اختياري)')}</Label>
          <input id="gr-payer" className="input w-full" value={payer} onChange={(event) => setPayer(event.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gr-reference">{t('رقم مرجعي (اختياري)')}</Label>
          <input id="gr-reference" className="input w-full" dir="ltr" value={reference} onChange={(event) => setReference(event.target.value)} />
        </div>
        <div className="space-y-1 md:col-span-2">
          <Label htmlFor="gr-description">{t('البيان (اختياري)')}</Label>
          <input id="gr-description" className="input w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
        </div>
        <div className="space-y-1 md:col-span-2">
          <Label htmlFor="gr-attachment">{t('مرفق (اختياري)')}</Label>
          <input id="gr-attachment" type="file" className="text-sm" onChange={(event) => setAttachment(event.target.files?.[0] ?? null)} />
        </div>
      </div>
      {withVat && totalCents > 0 ? (
        <p className="text-sm text-slate-600" data-testid="gr-total">
          {t('الضريبة')}: {money(fromCents(taxCents))} — {t('الإجمالي المستلم')}: {money(fromCents(totalCents))}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>{t('رجوع')}</Button>
        <Button type="button" onClick={submit} disabled={cashId === null || creditId === null || !Number(amount) || add.isPending}>
          {add.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : null}
          {t('تسجيل السند')}
        </Button>
      </div>
    </div>
  )
}
