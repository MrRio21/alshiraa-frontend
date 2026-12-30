import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'
import { formatDate } from '@/lib/formatDate'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { VOUCHER_SIDES } from '../../constants/documentSides'
import { useClientDepositBalance } from '../../hooks/useClientDeposits'
import { usePaymentVoucher, useSavePaymentVoucher } from '../../hooks/usePaymentVouchers'
import { useYardAccountingOptions, useYardChoice } from '../../hooks/useYardAccounting'
import { YARD_VOUCHER_TYPES, voucherTypePermission, type PaymentVoucher, type PaymentVoucherInput, type PaymentVoucherType } from '../../types/paymentVoucher.type'
import { fieldErrors, today } from '../expenses/expenseFormUtils'
import { DepositRefundSection } from '../vouchers/DepositRefundSection'
import { EmployeeAdvanceSection, PartyPaymentSection } from '../vouchers/VoucherSections'
import { VOUCHER_TYPE_META, VOUCHER_TYPE_TONE, voucherJournal } from '../vouchers/voucherTypes'
import { YardAccountSelect, YardField } from './YardFields'

const LIST = VOUCHER_SIDES.yards.path
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp'

/**
 * A yard's payment voucher: an expense, a supplier payment, a deposit refund or an employee's advance (?type=).
 * Salaries are paid on the yard payroll; one is only edited here. Edit: type, yard and party fixed.
 */
export function YardVoucherFormPage() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const editId = params.voucherId ? Number(params.voucherId) : null
  const { data: voucher } = usePaymentVoucher(editId, 'yards')
  const types = YARD_VOUCHER_TYPES.filter((type) => type !== 'salary' && hasPermission(voucherTypePermission(type, 'yards')))
  const [picked, setPicked] = useState<PaymentVoucherType | null>(null)
  const type = picked ?? types.find((item) => item === searchParams.get('type')) ?? types[0]

  if (editId ? !voucher : !type) {
    return (
      <TransportListPageLayout>
        {editId ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /> : <p className="text-sm text-slate-500">{t('ليس لديك صلاحية على أي نوع صرف.')}</p>}
      </TransportListPageLayout>
    )
  }
  if (voucher) return <YardVoucherForm key={voucher.id} type={voucher.type} voucher={voucher} />

  return <YardVoucherForm key={type} type={type} voucher={null} chooser={types.length > 1 ? <TypeChoice types={types} value={type} onChange={setPicked} /> : null} />
}

function TypeChoice({ types, value, onChange }: { types: PaymentVoucherType[]; value: PaymentVoucherType; onChange: (type: PaymentVoucherType) => void }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label={t('نوع الصرف')}>
      {types.map((type) => {
        const { icon: Icon, label } = VOUCHER_TYPE_META[type]
        const active = type === value
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(type)}
            className={cn(
              'flex items-center gap-2.5 rounded-xl border bg-white p-2.5 text-start text-sm transition-colors',
              active ? 'border-navy-600 font-semibold text-navy-800 ring-1 ring-navy-600' : 'border-slate-200 font-medium text-slate-700 hover:border-navy-300 hover:bg-slate-50',
            )}
          >
            <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', VOUCHER_TYPE_TONE[type])}>
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            {label}
          </button>
        )
      })}
    </div>
  )
}

function YardVoucherForm({ type, voucher, chooser }: { type: PaymentVoucherType; voucher: PaymentVoucher | null; chooser?: React.ReactNode }) {
  const navigate = useNavigate()
  const save = useSavePaymentVoucher('yards')
  const { data: options } = useYardAccountingOptions()
  const [yardId, setYardId] = useYardChoice(true, voucher?.yard?.id ?? null)
  const [date, setDate] = useState(voucher?.voucher_date ?? today())
  const [amount, setAmount] = useState(voucher?.amount ?? '')
  const [cashAccountId, setCashAccountId] = useState<number | null>(voucher?.cash_account?.id ?? null)
  const [expenseAccountId, setExpenseAccountId] = useState<number | null>(voucher?.expense_account?.id ?? null)
  const [partyId, setPartyId] = useState<number | null>(voucher?.supplier_id ?? voucher?.client_id ?? null)
  const [advanceId, setAdvanceId] = useState<number | null>(voucher?.employee_advance?.id ?? null)
  const [allocations, setAllocations] = useState<Record<number, string>>(() =>
    Object.fromEntries((voucher?.allocations ?? []).map((allocation) => [allocation.purchase_invoice_id, allocation.amount ?? ''])),
  )
  const [description, setDescription] = useState(voucher?.description ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [removeAttachment, setRemoveAttachment] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const supplier = type === 'supplier_payment'
  const refund = type === 'deposit_refund'
  const advance = type === 'employee_advance'
  // computed from HR, never typed
  const fixedAmount = advance || type === 'salary'
  const fixedName = voucher?.party ? localizedName(voucher.party) : null
  const { data: balance } = useClientDepositBalance(refund ? partyId : null, 'yards', yardId)
  // on edit this voucher's own amount is out of the balance already
  const refundable = refund && balance ? Number(balance) + Number(voucher?.amount ?? 0) : null

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (!yardId) missing.yard_id = t('اختر الساحة')
    if (advance && !advanceId) missing.employee_advance_id = t('اختر طلب السلفة')
    else if (!(Number(amount) > 0)) missing.amount = t('أدخل المبلغ')
    if (!cashAccountId) missing.cash_account_id = t('اختر الخزينة أو البنك أو المحفظة')
    if (type === 'general_expense' && !expenseAccountId) missing.expense_account_id = t('اختر حساب الصرف')
    if (supplier && !partyId) missing.supplier_id = t('اختر المورد')
    if (refund && !partyId) missing.client_id = t('اختر العميل')
    if (refundable !== null && Number(amount) > refundable) missing.amount = t('المبلغ أكبر من رصيد أمانات العميل')
    if (Object.keys(missing).length) return setErrors(missing)

    const data: PaymentVoucherInput = {
      type,
      yard_id: yardId as number,
      voucher_date: date,
      amount: Number(amount),
      cash_account_id: cashAccountId as number,
      description: description.trim() || null,
      attachment: file,
      remove_attachment: removeAttachment && !file,
    }
    if (type === 'general_expense') data.expense_account_id = expenseAccountId as number
    if (refund) data.client_id = partyId as number
    if (advance) data.employee_advance_id = advanceId as number
    if (supplier) {
      data.supplier_id = partyId as number
      data.allocations = Object.entries(allocations)
        .filter(([, value]) => Number(value) > 0)
        .map(([invoiceId, value]) => ({ purchase_invoice_id: Number(invoiceId), amount: Number(value) }))
    }
    save.mutate({ id: voucher?.id ?? null, data }, { onSuccess: () => navigate(LIST), onError: (error: unknown) => setErrors(fieldErrors(error)) })
  }

  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="space-y-1">
        <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4 ltr:rotate-180" />
          {t('مصروفات وسندات صرف الساحات')}
        </Link>
        <h1 className="text-xl font-bold text-slate-800">{voucher ? `${t('تعديل')} ${voucher.number} — ${VOUCHER_TYPE_META[type].label}` : t('سند صرف ساحة جديد')}</h1>
        <p className="text-sm text-slate-500">{voucherJournal(type, 'yards')}</p>
      </div>
      {chooser}

      <form onSubmit={submit} className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start" data-testid="yard-voucher-form">
        <section className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <YardField
              id="yv-yard"
              fixed={voucher?.yard}
              value={yardId}
              error={errors.yard_id}
              onChange={(id) => {
                setYardId(id)
                setAllocations({})
                if (advance) {
                  setAdvanceId(null)
                  setAmount('')
                }
              }}
            />
            {type === 'general_expense' ? (
              <div className="space-y-2">
                <Label htmlFor="yv-expense">{t('حساب الصرف')} <span className="text-red-500">*</span></Label>
                <YardAccountSelect id="yv-expense" of="expense" value={expenseAccountId} onChange={setExpenseAccountId} />
                {error('expense_account_id')}
              </div>
            ) : null}
          </div>
          {supplier ? (
            <PartyPaymentSection
              partyType="supplier"
              partyId={partyId}
              onPartyChange={setPartyId}
              fixedName={fixedName}
              voucherId={voucher?.id ?? null}
              amount={amount}
              onAmountChange={setAmount}
              allocations={allocations}
              onAllocationsChange={setAllocations}
              errors={errors}
              yard={{ id: yardId, suppliers: (options?.suppliers ?? []).map((row) => ({ id: row.id, name: localizedName(row) })) }}
            />
          ) : null}
          {advance ? (
            <EmployeeAdvanceSection
              advanceId={advanceId}
              onAdvanceChange={(request) => {
                setAdvanceId(request?.id ?? null)
                setAmount(request?.amount ?? '')
              }}
              voucher={voucher}
              errors={errors}
              yard={{ id: yardId }}
            />
          ) : null}
          {type === 'salary' ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">
              {fixedName} <span className="font-normal text-slate-500">({formatDate(voucher?.salary_month)})</span>
            </p>
          ) : null}
          {refund ? (
            <DepositRefundSection
              activity="yards"
              clientId={partyId}
              onClientChange={setPartyId}
              fixedName={fixedName}
              available={refundable}
              amount={amount}
              onAmountChange={setAmount}
              error={errors.client_id}
            />
          ) : null}
        </section>

        <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 xl:sticky xl:top-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-1">
            <div className="space-y-2">
              <Label htmlFor="yv-date">{t('التاريخ')} <span className="text-red-500">*</span></Label>
              <FieldInput id="yv-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
              {error('voucher_date')}
            </div>
            <div className="space-y-2">
              <Label htmlFor="yv-amount">{t('المبلغ')} <span className="text-red-500">*</span></Label>
              <NumberInput id="yv-amount" disabled={fixedAmount} value={amount} onValueChange={setAmount} unit={t('ر.س')} className="pr-12" />
              {error('amount')}
            </div>
            <div className="space-y-2">
              <Label htmlFor="yv-cash">{t('دُفع من')} <span className="text-red-500">*</span></Label>
              <YardAccountSelect id="yv-cash" of="cash" yardId={yardId} value={cashAccountId} onChange={setCashAccountId} />
              {error('cash_account_id')}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="yv-description">{t('البيان')}</Label>
            <textarea id="yv-description" className="input min-h-[56px] w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
            {error('description')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="yv-file">{t('المرفق (اختياري)')}</Label>
            {voucher?.has_attachment && !file ? (
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={removeAttachment} onChange={(event) => setRemoveAttachment(event.target.checked)} />
                {t('حذف المرفق الحالي')} ({voucher.attachment_name})
              </label>
            ) : null}
            <FieldInput id="yv-file" type="file" accept={ACCEPT} onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
            {error('attachment')}
          </div>
          <div className="flex gap-2 [&>button]:flex-1">
            <Button type="button" variant="outline" onClick={() => navigate(LIST)}>{t('إلغاء')}</Button>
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
