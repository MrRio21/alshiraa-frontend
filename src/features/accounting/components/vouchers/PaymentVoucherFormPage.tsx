import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'
import { SearchableOptionSelect } from '@/components/shared/SearchableOptionSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { localizedName } from '@/i18n/locale'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { usePaymentVoucher, useSavePaymentVoucher } from '../../hooks/usePaymentVouchers'
import { PAYMENT_SOURCE_KINDS } from '../../types/account.type'
import {
  PAYMENT_VOUCHER_TYPES,
  voucherPartyType,
  voucherTypePermission,
  type PaymentVoucher,
  type PaymentVoucherInput,
  type PaymentVoucherType,
} from '../../types/paymentVoucher.type'
import { AccountSelect } from '../expenses/AccountSelect'
import { fieldErrors, today } from '../expenses/expenseFormUtils'
import { DriverSection, EmployeeAdvanceSection, GeneralExpenseSection, PartyPaymentSection, SalarySection, type ExpenseLink } from './VoucherSections'
import { VOUCHER_TYPE_META } from './voucherTypes'

const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp'
const LIST = '/accounting/payment-vouchers'

function isVoucherType(value: string | null): value is PaymentVoucherType {
  return value !== null && (PAYMENT_VOUCHER_TYPES as string[]).includes(value)
}

/**
 * New voucher: the accountant first picks what he is paying (only the types
 * he holds), then the form for that type renders. Edit: type and party fixed.
 */
export function PaymentVoucherFormPage() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const editId = params.voucherId ? Number(params.voucherId) : null
  const { data: voucher, isLoading } = usePaymentVoucher(editId)
  const requested = searchParams.get('type')

  if (editId) {
    if (isLoading || !voucher) {
      return (
        <TransportListPageLayout>
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
        </TransportListPageLayout>
      )
    }
    return <PaymentVoucherForm key={voucher.id} type={voucher.type} voucher={voucher} />
  }

  if (isVoucherType(requested) && hasPermission(voucherTypePermission(requested))) {
    return <PaymentVoucherForm key={requested} type={requested} voucher={null} />
  }

  return <VoucherTypePicker />
}

/** Which type is being paid: a select of the types the user holds (new vouchers only). */
function VoucherTypeSelect({ value }: { value: PaymentVoucherType | null }) {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const types = PAYMENT_VOUCHER_TYPES.filter((type) => hasPermission(voucherTypePermission(type)))

  if (types.length === 0) {
    return <p className="text-sm text-slate-500">{t('ليس لديك صلاحية على أي نوع صرف.')}</p>
  }

  // The searchable select works on numeric ids: a type is its position in the list.
  const options = types.map((type, index) => ({ id: index + 1, name: VOUCHER_TYPE_META[type].label }))
  const selectedId = value === null ? null : types.indexOf(value) + 1 || null

  return (
    <div className="max-w-md space-y-2">
      <Label htmlFor="pv-type">{t('نوع الصرف')} <span className="text-red-500">*</span></Label>
      <SearchableOptionSelect
        id="pv-type"
        options={options}
        value={selectedId}
        allowEmpty={false}
        placeholder={t('— اختار هتصرف إيه —')}
        searchPlaceholder={t('ابحث بنوع الصرف...')}
        onChange={(id) => {
          const next = id === null ? null : types[id - 1]
          if (next && next !== value) navigate(`${LIST}/new?type=${next}`, { replace: value !== null })
        }}
      />
      {value ? <p className="text-xs text-slate-500">{VOUCHER_TYPE_META[value].description}</p> : null}
    </div>
  )
}

/** Step one: nothing chosen yet. */
function VoucherTypePicker() {
  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="space-y-1">
        <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4" />
          {t('سندات الصرف')}
        </Link>
        <h1 className="text-xl font-bold text-slate-800">{t('سند صرف جديد')}</h1>
      </div>
      <div className="max-w-4xl rounded-xl border border-slate-200 bg-white p-5">
        <VoucherTypeSelect value={null} />
      </div>
    </TransportListPageLayout>
  )
}

function initialAllocations(voucher: PaymentVoucher | null): Record<number, string> {
  return Object.fromEntries((voucher?.allocations ?? []).map((allocation) => [allocation.purchase_invoice_id, allocation.amount ?? '']))
}

/** Step two: the form for one type. */
function PaymentVoucherForm({ type, voucher }: { type: PaymentVoucherType; voucher: PaymentVoucher | null }) {
  const navigate = useNavigate()
  const save = useSavePaymentVoucher()
  const meta = VOUCHER_TYPE_META[type]
  const partyType = voucherPartyType(type)
  const fixedName = voucher?.party ? localizedName(voucher.party) : null

  const [date, setDate] = useState(voucher?.voucher_date ?? today())
  const [amount, setAmount] = useState(voucher?.amount ?? '')
  const [cashAccountId, setCashAccountId] = useState<number | null>(voucher?.cash_account?.id ?? null)
  const [description, setDescription] = useState(voucher?.description ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [removeAttachment, setRemoveAttachment] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [partyId, setPartyId] = useState<number | null>(voucher?.carrier_id ?? voucher?.supplier_id ?? voucher?.employee_id ?? voucher?.driver_id ?? null)
  const [advanceId, setAdvanceId] = useState<number | null>(voucher?.employee_advance?.id ?? null)
  const [allocations, setAllocations] = useState<Record<number, string>>(() => initialAllocations(voucher))
  const [month, setMonth] = useState(voucher?.salary_month ?? today().slice(0, 7))
  const [expenseAccountId, setExpenseAccountId] = useState<number | null>(voucher?.expense_account?.id ?? null)
  const [link, setLink] = useState<ExpenseLink>({
    shipmentId: voucher?.shipment?.id ?? null,
    shipmentLabel: voucher?.shipment?.transaction_number ?? null,
    tripId: voucher?.transport_trip?.id ?? null,
  })
  const [vehicleId, setVehicleId] = useState<number | null>(voucher?.vehicle?.id ?? null)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (!cashAccountId) missing.cash_account_id = t('اختر الخزينة أو البنك أو المحفظة')
    if (!(Number(amount) > 0)) missing.amount = type === 'salary' ? t('مفيش صافي مستحق للموظف عن الشهر ده') : t('أدخل المبلغ')
    if (type === 'employee_advance' && !advanceId) missing.employee_advance_id = t('اختر طلب السلفة')
    if (type !== 'general_expense' && type !== 'employee_advance' && !partyId) missing.party = t('اختر الجهة')
    if (type === 'general_expense' && !expenseAccountId) missing.expense_account_id = t('اختر حساب الصرف')
    if (Object.keys(missing).length) {
      setErrors(missing)
      return
    }

    const data: PaymentVoucherInput = {
      type,
      voucher_date: date,
      amount: Number(amount),
      cash_account_id: cashAccountId as number,
      description: description.trim() || null,
      attachment: file,
      remove_attachment: removeAttachment && !file,
    }
    if (partyType === 'carrier') data.carrier_id = partyId as number
    if (partyType === 'supplier') data.supplier_id = partyId as number
    if (partyType) {
      data.allocations = Object.entries(allocations)
        .filter(([, value]) => Number(value) > 0)
        .map(([invoiceId, value]) => ({ purchase_invoice_id: Number(invoiceId), amount: Number(value) }))
    }
    if (type === 'salary') {
      data.employee_id = partyId as number
      data.salary_month = month
    }
    if (type === 'driver_settlement') data.driver_id = partyId as number
    if (type === 'employee_advance') data.employee_advance_id = advanceId as number
    if (type === 'general_expense') {
      data.expense_account_id = expenseAccountId as number
      data.shipment_id = link.shipmentId
      data.transport_trip_id = link.tripId
      data.vehicle_id = vehicleId
    }

    save.mutate(
      { id: voucher?.id ?? null, data },
      { onSuccess: () => navigate(LIST), onError: (error: unknown) => setErrors(fieldErrors(error)) },
    )
  }

  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="space-y-1">
        <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4" />
          {t('سندات الصرف')}
        </Link>
        <h1 className="text-xl font-bold text-slate-800">{voucher ? `${t('تعديل')} ${voucher.number} — ${meta.label}` : t('سند صرف جديد')}</h1>
        <p className="text-sm text-slate-500">{meta.journal}</p>
      </div>

      <form onSubmit={submit} className="max-w-4xl space-y-5 rounded-xl border border-slate-200 bg-white p-5" data-testid="payment-voucher-form">
        {voucher ? null : <div className="border-b border-slate-100 pb-4"><VoucherTypeSelect value={type} /></div>}
        {partyType ? (
          <PartyPaymentSection
            partyType={partyType}
            partyId={partyId}
            onPartyChange={setPartyId}
            fixedName={fixedName}
            voucherId={voucher?.id ?? null}
            amount={amount}
            allocations={allocations}
            onAllocationsChange={setAllocations}
            errors={errors}
          />
        ) : null}
        {type === 'salary' ? (
          <SalarySection
            employeeId={partyId}
            onEmployeeChange={setPartyId}
            fixedName={fixedName}
            month={month}
            onMonthChange={setMonth}
            voucher={voucher}
            onNetChange={setAmount}
            errors={errors}
          />
        ) : null}
        {type === 'employee_advance' ? (
          <EmployeeAdvanceSection
            advanceId={advanceId}
            onAdvanceChange={(advance) => {
              setAdvanceId(advance?.id ?? null)
              setAmount(advance?.amount ?? '')
            }}
            voucher={voucher}
            errors={errors}
          />
        ) : null}
        {type === 'driver_settlement' ? (
          <DriverSection
            settlement
            driverId={partyId}
            onDriverChange={setPartyId}
            fixedName={fixedName}
            voucherId={voucher?.id ?? null}
            onPayBalance={setAmount}
            errors={errors}
          />
        ) : null}
        {type === 'general_expense' ? (
          <GeneralExpenseSection
            accountId={expenseAccountId}
            onAccountChange={setExpenseAccountId}
            link={link}
            onLinkChange={setLink}
            vehicleId={vehicleId}
            onVehicleChange={setVehicleId}
            errors={errors}
          />
        ) : null}
        {error('party')}

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="pv-date">{t('التاريخ')} <span className="text-red-500">*</span></Label>
            <Input id="pv-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            {error('voucher_date')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="pv-amount">{t('المبلغ')} <span className="text-red-500">*</span></Label>
            <NumberInput
              id="pv-amount"
              value={amount}
              onValueChange={setAmount}
              unit={t('ر.س')}
              className="pr-12"
              readOnly={type === 'employee_advance' || type === 'salary'}
              title={type === 'employee_advance' ? t('مبلغ السند هو مبلغ طلب السلفة') : type === 'salary' ? t('صافي المرتب بيتحسب من HR') : undefined}
            />
            {error('amount')}
          </div>
          <div className="space-y-2">
            <Label htmlFor="pv-cash">{t('اتدفع من')} <span className="text-red-500">*</span></Label>
            <AccountSelect id="pv-cash" kinds={PAYMENT_SOURCE_KINDS} value={cashAccountId} onChange={setCashAccountId} />
            {error('cash_account_id')}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="pv-description">{t('البيان')}</Label>
          <textarea id="pv-description" className="input min-h-[56px] w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
          {error('description')}
        </div>
        <div className="space-y-2">
          <Label htmlFor="pv-file">{t('المرفق (اختياري)')}</Label>
          {voucher?.has_attachment && !file ? (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={removeAttachment} onChange={(event) => setRemoveAttachment(event.target.checked)} />
              {t('حذف المرفق الحالي')} ({voucher.attachment_name})
            </label>
          ) : null}
          <Input id="pv-file" type="file" accept={ACCEPT} onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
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
