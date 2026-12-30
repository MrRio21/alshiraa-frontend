import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { NumberInput } from '@/components/ui/number-input'
import { ClientSearchSelect } from '../shared/ClientSearchSelect'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useAddClientDeposit, useClientDepositBalance, useUpdateClientDeposit } from '../../hooks/useClientDeposits'
import type { ClientDeposit, ClientDepositInput, ClientDepositType } from '../../types/clientDeposit.type'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { useYardChoice } from '../../hooks/useYardAccounting'
import { CashAccountField, YardField } from '../yard-accounts/YardFields'
import { fieldErrors, today } from '../expenses/expenseFormUtils'
import { formatAmount } from '../shared/formatAmount'

const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp'

/** A deposit receipt (new, or an edit) in a popup over the deposits list. */
export function ClientDepositDialog({ side = 'transport', deposit, onClose }: { side?: InvoiceSide; deposit: ClientDeposit | null; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{deposit ? `${t('تعديل')} ${deposit.number}` : t('سند قبض أمانة')}</DialogTitle>
          <DialogDescription>{side === 'yards' ? t('مدين: الخزينة أو البنك — دائن: أمانات عملاء الساحات') : journalHint(deposit?.type ?? 'receipt')}</DialogDescription>
        </DialogHeader>
        <ClientDepositForm side={side} deposit={deposit} onDone={onClose} />
      </DialogContent>
    </Dialog>
  )
}

function journalHint(type: ClientDepositType): string {
  return type === 'receipt' ? t('مدين: الخزينة أو البنك — دائن: أمانات العملاء') : t('مدين: أمانات العملاء — دائن: الخزينة أو البنك')
}

/** The deposit receipt form itself (also a type on the new receipt page). */
export function ClientDepositForm({ side = 'transport', deposit, onDone }: { side?: InvoiceSide; deposit: ClientDeposit | null; onDone: () => void }) {
  const type: ClientDepositType = deposit?.type ?? 'receipt'
  const add = useAddClientDeposit(type, side)
  const update = useUpdateClientDeposit(side)
  const yards = side === 'yards'
  const [yardId, setYardId] = useYardChoice(yards, deposit?.yard?.id ?? null)
  const isPending = add.isPending || update.isPending

  const [clientId, setClientId] = useState<number | null>(deposit?.client_id ?? null)
  const [date, setDate] = useState(deposit?.deposit_date ?? today())
  const [amount, setAmount] = useState(deposit?.amount ?? '')
  const [cashAccountId, setCashAccountId] = useState<number | null>(deposit?.cash_account?.id ?? null)
  const [description, setDescription] = useState(deposit?.description ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [removeAttachment, setRemoveAttachment] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { data: balance } = useClientDepositBalance(clientId, side, yardId)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (yards && !yardId) missing.yard_id = t('اختر الساحة')
    if (!clientId) missing.client_id = t('اختر العميل')
    if (!cashAccountId) missing.cash_account_id = t('اختر الخزينة أو البنك')
    if (!(Number(amount) > 0)) missing.amount = t('أدخل المبلغ')
    if (Object.keys(missing).length) {
      setErrors(missing)
      return
    }
    const data: ClientDepositInput = {
      client_id: deposit ? undefined : (clientId as number),
      yard_id: deposit ? undefined : (yardId ?? undefined),
      deposit_date: date,
      amount: Number(amount),
      cash_account_id: cashAccountId as number,
      description: description.trim() || null,
      attachment: file,
      remove_attachment: removeAttachment && !file,
    }
    const options = {
      onSuccess: onDone,
      onError: (error: unknown) => setErrors(fieldErrors(error)),
    }
    if (deposit) update.mutate({ id: deposit.id, data }, options)
    else add.mutate(data, options)
  }

  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)

  return (
      <form onSubmit={submit} className="space-y-4" data-testid="client-deposit-form">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {yards ? <YardField id="cd-yard" fixed={deposit?.yard} value={yardId} onChange={setYardId} error={errors.yard_id} /> : null}
          <div className={cn('space-y-2', !yards && 'md:col-span-2')}>
            <Label htmlFor="cd-client">{t('العميل')} <span className="text-red-500">*</span></Label>
            {deposit ? (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">{deposit.client ? localizedName(deposit.client) : '—'}</p>
            ) : (
              <ClientSearchSelect id="cd-client" value={clientId} onChange={setClientId} />
            )}
            {clientId && balance !== undefined && balance !== null ? (
              <p className="text-sm text-slate-600" data-testid="deposit-balance">
                {yards ? t('رصيد أمانات العميل في الساحة') : t('رصيد أمانات العميل')}: <span dir="ltr" className="font-mono font-semibold">{formatAmount(balance)}</span>
              </p>
            ) : null}
            {error('client_id')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cd-date">{t('التاريخ')} <span className="text-red-500">*</span></Label>
            <FieldInput id="cd-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
            {error('deposit_date')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cd-amount">{t('المبلغ')} <span className="text-red-500">*</span></Label>
            <NumberInput id="cd-amount" value={amount} onValueChange={setAmount} unit={t('ر.س')} className="pr-12" />
            {error('amount')}
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="cd-cash">
              {type === 'receipt' ? t('استُلم في') : t('صُرف من')} <span className="text-red-500">*</span>
            </Label>
            <CashAccountField side={side} yardId={yardId} id="cd-cash" value={cashAccountId} onChange={setCashAccountId} />
            {error('cash_account_id')}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cd-description">{t('البيان')}</Label>
          <textarea id="cd-description" className="input min-h-[56px] w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
          {error('description')}
        </div>
        <div className="space-y-2">
          <Label htmlFor="cd-file">{t('المرفق (اختياري)')}</Label>
          {deposit?.has_attachment && !file ? (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={removeAttachment} onChange={(event) => setRemoveAttachment(event.target.checked)} />
              {t('حذف المرفق الحالي')} ({deposit.attachment_name})
            </label>
          ) : null}
          <FieldInput id="cd-file" type="file" accept={ACCEPT} onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          {error('attachment')}
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>{t('إلغاء')}</Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {t('حفظ السند')}
          </Button>
        </div>
      </form>
  )
}
