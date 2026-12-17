import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { NumberInput } from '@/components/ui/number-input'
import { ClientSearchSelect } from '../shared/ClientSearchSelect'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useAddClientDeposit, useClientDeposit, useClientDepositBalance, useUpdateClientDeposit } from '../../hooks/useClientDeposits'
import type { ClientDeposit, ClientDepositInput, ClientDepositType } from '../../types/clientDeposit.type'
import { AccountSelect } from '../expenses/AccountSelect'
import { fieldErrors, today } from '../expenses/expenseFormUtils'
import { PAYMENT_SOURCE_KINDS } from '../../types/account.type'
import { formatAmount } from '../shared/formatAmount'

const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp'

/**
 * New receipt or edit (/:id/edit) as a page. A new refund is a payment
 * voucher (رد أمانة عميل) now: ?type=refund goes there. The client is fixed on edit.
 */
export function ClientDepositFormPage() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const editId = params.depositId ? Number(params.depositId) : null
  const { data: deposit, isLoading } = useClientDeposit(editId)

  if (!editId && searchParams.get('type') === 'refund') {
    return <Navigate to="/accounting/payment-vouchers/new?type=deposit_refund" replace />
  }

  if (editId && (isLoading || !deposit)) {
    return (
      <TransportListPageLayout>
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      </TransportListPageLayout>
    )
  }

  return <ClientDepositPage key={deposit?.id ?? 'new'} deposit={deposit ?? null} />
}

const LIST = '/accounting/client-deposits'

function ClientDepositPage({ deposit }: { deposit: ClientDeposit | null }) {
  const navigate = useNavigate()
  const type: ClientDepositType = deposit?.type ?? 'receipt'

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="space-y-1">
        <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4 ltr:rotate-180" />
          {t('أمانات العملاء')}
        </Link>
        <h1 className="text-xl font-bold text-slate-800">{deposit ? `${t('تعديل')} ${deposit.number}` : t('سند قبض أمانة')}</h1>
        <p className="text-sm text-slate-500">{journalHint(type)}</p>
      </div>
      <div className="max-w-3xl rounded-xl border border-slate-200 bg-white p-5">
        <ClientDepositForm deposit={deposit} onDone={() => navigate(LIST)} />
      </div>
    </TransportListPageLayout>
  )
}

/** A deposit receipt (new, or an edit) in a popup over the deposits list. */
export function ClientDepositDialog({ deposit, onClose }: { deposit: ClientDeposit | null; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{deposit ? `${t('تعديل')} ${deposit.number}` : t('سند قبض أمانة')}</DialogTitle>
          <DialogDescription>{journalHint(deposit?.type ?? 'receipt')}</DialogDescription>
        </DialogHeader>
        <ClientDepositForm deposit={deposit} onDone={onClose} />
      </DialogContent>
    </Dialog>
  )
}

function journalHint(type: ClientDepositType): string {
  return type === 'receipt' ? t('مدين: الخزينة أو البنك — دائن: أمانات العملاء') : t('مدين: أمانات العملاء — دائن: الخزينة أو البنك')
}

/** The deposit receipt form itself (also a type on the new receipt page). */
export function ClientDepositForm({ deposit, onDone }: { deposit: ClientDeposit | null; onDone: () => void }) {
  const type: ClientDepositType = deposit?.type ?? 'receipt'
  const add = useAddClientDeposit(type)
  const update = useUpdateClientDeposit()
  const isPending = add.isPending || update.isPending

  const [clientId, setClientId] = useState<number | null>(deposit?.client_id ?? null)
  const [date, setDate] = useState(deposit?.deposit_date ?? today())
  const [amount, setAmount] = useState(deposit?.amount ?? '')
  const [cashAccountId, setCashAccountId] = useState<number | null>(deposit?.cash_account?.id ?? null)
  const [description, setDescription] = useState(deposit?.description ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [removeAttachment, setRemoveAttachment] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { data: balance } = useClientDepositBalance(clientId)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (!clientId) missing.client_id = t('اختر العميل')
    if (!cashAccountId) missing.cash_account_id = t('اختر الخزينة أو البنك')
    if (!(Number(amount) > 0)) missing.amount = t('أدخل المبلغ')
    if (Object.keys(missing).length) {
      setErrors(missing)
      return
    }
    const data: ClientDepositInput = {
      client_id: deposit ? undefined : (clientId as number),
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
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="cd-client">{t('العميل')} <span className="text-red-500">*</span></Label>
            {deposit ? (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">{deposit.client ? localizedName(deposit.client) : '—'}</p>
            ) : (
              <ClientSearchSelect id="cd-client" value={clientId} onChange={setClientId} />
            )}
            {clientId && balance !== undefined && balance !== null ? (
              <p className="text-sm text-slate-600" data-testid="deposit-balance">
                {t('رصيد أمانات العميل')}: <span dir="ltr" className="font-mono font-semibold">{formatAmount(balance)}</span>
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
            <AccountSelect id="cd-cash" kinds={PAYMENT_SOURCE_KINDS} value={cashAccountId} onChange={setCashAccountId} />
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
