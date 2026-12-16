import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { t } from '@/i18n/t'
import { TransportVehicleSelect } from '@/features/transport/components/shared/TransportVehicleSelect'
import { useAddPaymentVoucher, useUpdateServiceExpense } from '../../hooks/useServiceExpenses'
import type { PaymentVoucherInput, ServiceExpense } from '../../types/serviceExpense.type'
import { AccountSelect } from './AccountSelect'
import { fieldErrors, today } from './expenseFormUtils'
import { PAYMENT_SOURCE_KINDS } from '../../types/account.type'

interface PaymentVoucherFormProps {
  itemId: number
  expense?: ServiceExpense
  onDone: () => void
}

/** A payment voucher on the service: from a cash box, bank, wallet or partner account to an expense account (no supplier). */
export function PaymentVoucherForm({ itemId, expense, onDone }: PaymentVoucherFormProps) {
  const add = useAddPaymentVoucher(itemId)
  const update = useUpdateServiceExpense(itemId)
  const isPending = add.isPending || update.isPending

  const [date, setDate] = useState(expense?.expense_date ?? today())
  const [cashAccountId, setCashAccountId] = useState<number | null>(expense?.cash_account?.id ?? null)
  const [expenseAccountId, setExpenseAccountId] = useState<number | null>(expense?.expense_account?.id ?? null)
  const [amount, setAmount] = useState(expense?.total ?? '')
  const [description, setDescription] = useState(expense?.description ?? '')
  const [vehicleId, setVehicleId] = useState<number | null>(expense?.vehicle?.id ?? null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (!cashAccountId) missing.cash_account_id = t('اختر الحساب المصروف منه')
    if (!expenseAccountId) missing.expense_account_id = t('اختر حساب الصرف')
    if (!(Number(amount) > 0)) missing.amount = t('أدخل المبلغ')
    if (Object.keys(missing).length) {
      setErrors(missing)
      return
    }
    const data: PaymentVoucherInput = {
      expense_date: date,
      cash_account_id: cashAccountId as number,
      expense_account_id: expenseAccountId as number,
      amount: Number(amount),
      vehicle_id: vehicleId,
      description: description.trim() || null,
    }
    const options = { onSuccess: onDone, onError: (error: unknown) => setErrors(fieldErrors(error)) }
    if (expense) update.mutate({ id: expense.id, data }, options)
    else add.mutate(data, options)
  }

  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)

  return (
    <form onSubmit={submit} className="space-y-4" data-testid="payment-voucher-form">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pv-date">{t('تاريخ السند')} <span className="text-red-500">*</span></Label>
          <FieldInput id="pv-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
          {error('expense_date')}
        </div>
        <div className="space-y-2">
          <Label htmlFor="pv-amount">{t('المبلغ')} <span className="text-red-500">*</span></Label>
          <NumberInput id="pv-amount" value={amount} onValueChange={setAmount} unit={t('ر.س')} className="pr-12" />
          {error('amount')}
          {error('total')}
        </div>
        <div className="space-y-2">
          <Label htmlFor="pv-cash">{t('الدائن (صُرف من)')} <span className="text-red-500">*</span></Label>
          <AccountSelect id="pv-cash" kinds={PAYMENT_SOURCE_KINDS} value={cashAccountId} onChange={setCashAccountId} />
          {error('cash_account_id')}
        </div>
        <div className="space-y-2">
          <Label htmlFor="pv-expense">{t('حساب الصرف (المدين)')} <span className="text-red-500">*</span></Label>
          <AccountSelect id="pv-expense" kinds={['expense']} value={expenseAccountId} onChange={setExpenseAccountId} />
          {error('expense_account_id')}
        </div>
        <div className="space-y-2">
          <Label>{t('المركبة (اختياري)')}</Label>
          <TransportVehicleSelect value={vehicleId} onChange={(id) => setVehicleId(id)} activeOnly={false} placeholder={t('— بدون مركبة (أو مركبة الرحلة) —')} />
          {error('vehicle_id')}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="pv-description">{t('البيان')}</Label>
        <textarea id="pv-description" className="input min-h-[56px] w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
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
