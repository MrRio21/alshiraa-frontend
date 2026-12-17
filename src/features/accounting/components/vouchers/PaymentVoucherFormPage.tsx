import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { localizedName } from '@/i18n/locale'
import { useAuthStore } from '@/store/authStore'
import { SelectField } from '@/components/ui/select-field'
import { FieldInput } from '@/components/ui/field-input'
import { t } from '@/i18n/t'
import { usePaymentVoucher, usePaymentVoucherTypes, useSavePaymentVoucher } from '../../hooks/usePaymentVouchers'
import { useVatDue } from '../../hooks/useVatSettlements'
import { useZakatDue } from '../../hooks/useZakatTax'
import { usePartnersSummary } from '../../hooks/useProfitDistributions'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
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
import { DriverSection, EmployeeAdvanceSection, GeneralExpenseSection, PartyPaymentSection, SalarySection, ServiceExpenseSection, type ExpenseLink } from './VoucherSections'
import { PAYROLL_ENTRY, PAYROLL_TYPES, VOUCHER_TYPE_META, isPayrollType } from './voucherTypes'
import { DepositRefundSection } from './DepositRefundSection'
import { useClientDepositBalance } from '../../hooks/useClientDeposits'

const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp'
const LIST = '/accounting/payment-vouchers'

function isVoucherType(value: string | null): value is PaymentVoucherType {
  return value !== null && (PAYMENT_VOUCHER_TYPES as string[]).includes(value)
}

/**
 * The types the user may add now: the ones he holds that the server offers
 * (it drops the driver settlement while allowances are paid with the salary).
 */
function useCreatableTypes(): { types: PaymentVoucherType[]; isLoading: boolean } {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: offered, isLoading } = usePaymentVoucherTypes()
  const types = PAYMENT_VOUCHER_TYPES.filter((type) => hasPermission(voucherTypePermission(type)) && (offered ?? []).includes(type))
  return { types, isLoading }
}

/**
 * New voucher: the accountant first picks what he is paying (only the types
 * he may add), then the form for that type renders. Edit: type and party fixed.
 */
export function PaymentVoucherFormPage() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const { types: creatable, isLoading: typesLoading } = useCreatableTypes()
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

  if (typesLoading) {
    return (
      <TransportListPageLayout>
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      </TransportListPageLayout>
    )
  }

  if (isVoucherType(requested) && creatable.includes(requested)) {
    return <PaymentVoucherForm key={requested} type={requested} voucher={null} creatable={creatable} />
  }

  return <VoucherTypePicker creatable={creatable} />
}

/**
 * Which type is being paid (new vouchers only). Salary and driver settlement
 * are one entry, «مرتب ورد سائق»: the form shows a switch between them only
 * when allowances are paid on their own.
 */
function VoucherTypeSelect({ value, creatable }: { value: PaymentVoucherType | null; creatable: PaymentVoucherType[] }) {
  const navigate = useNavigate()

  if (creatable.length === 0) {
    return <p className="text-sm text-slate-500">{t('ليس لديك صلاحية على أي نوع صرف.')}</p>
  }

  const payrollTarget = PAYROLL_TYPES.find((type) => creatable.includes(type)) ?? null
  const entries: { target: PaymentVoucherType | null; path: string; label: string; description: string }[] = []
  for (const type of creatable) {
    if (isPayrollType(type)) {
      if (type === payrollTarget) entries.push({ target: type, path: `${LIST}/new?type=${type}`, label: PAYROLL_ENTRY.label, description: PAYROLL_ENTRY.description })
    } else {
      entries.push({ target: type, path: `${LIST}/new?type=${type}`, label: VOUCHER_TYPE_META[type].label, description: VOUCHER_TYPE_META[type].description })
    }
  }

  // The searchable select works on numeric ids: an entry is its position in the list.
  const options = entries.map((entry, index) => ({ id: index + 1, name: entry.label }))
  const selectedIndex = value === null ? -1 : entries.findIndex((entry) => entry.target !== null && (entry.target === value || (isPayrollType(value) && isPayrollType(entry.target))))
  const selected = selectedIndex >= 0 ? entries[selectedIndex] : null

  return (
    <div className="max-w-md space-y-2">
      <Label htmlFor="pv-type">{t('نوع الصرف')} <span className="text-red-500">*</span></Label>
      <SelectField
        id="pv-type"
        options={options.map((option) => ({ value: option.id, label: option.name }))}
        value={selected ? selectedIndex + 1 : null}
        allowEmpty={false}
        placeholder={t('— اختر ما ستصرفه —')}
        searchPlaceholder={t('ابحث بنوع الصرف...')}
        onChange={(id) => {
          const next = id === null ? null : entries[id - 1]
          if (next && next !== selected) navigate(next.path, { replace: value !== null && next.target !== null })
        }}
      />
      {selected ? <p className="text-xs text-slate-500">{selected.description}</p> : null}
    </div>
  )
}

/** Salary or driver allowance, when the setting pays allowances on their own. */
function PayrollSwitch({ value, creatable }: { value: PaymentVoucherType; creatable: PaymentVoucherType[] }) {
  const navigate = useNavigate()
  if (!PAYROLL_TYPES.every((type) => creatable.includes(type))) return null

  return (
    <div className="space-y-2" role="group" aria-label={t('ماذا ستصرف')}>
      <Label>{t('ماذا ستصرف')}</Label>
      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
        {PAYROLL_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={value === type}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${value === type ? 'bg-white text-navy-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            onClick={() => {
              if (value !== type) navigate(`${LIST}/new?type=${type}`, { replace: true })
            }}
          >
            {PAYROLL_ENTRY.switchLabels[type]}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500">{VOUCHER_TYPE_META[value].description}</p>
    </div>
  )
}

/** Step one: nothing chosen yet. */
function VoucherTypePicker({ creatable }: { creatable: PaymentVoucherType[] }) {
  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="space-y-1">
        <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4 ltr:rotate-180" />
          {t('سندات الصرف')}
        </Link>
        <h1 className="text-xl font-bold text-slate-800">{t('سند صرف جديد')}</h1>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <VoucherTypeSelect value={null} creatable={creatable} />
      </div>
    </TransportListPageLayout>
  )
}

function initialAllocations(voucher: PaymentVoucher | null): Record<number, string> {
  return Object.fromEntries((voucher?.allocations ?? []).map((allocation) => [allocation.purchase_invoice_id, allocation.amount ?? '']))
}

/** Step two: the form for one type. */
function PaymentVoucherForm({ type, voucher, creatable = [] }: { type: PaymentVoucherType; voucher: PaymentVoucher | null; creatable?: PaymentVoucherType[] }) {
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

  const [partyId, setPartyId] = useState<number | null>(voucher?.carrier_id ?? voucher?.supplier_id ?? voucher?.employee_id ?? voucher?.driver_id ?? voucher?.client_id ?? null)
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
  const [serviceShipment, setServiceShipment] = useState<{ id: number; label: string } | null>(
    voucher?.shipment ? { id: voucher.shipment.id, label: voucher.shipment.transaction_number } : null,
  )
  const [serviceItemId, setServiceItemId] = useState<number | null>(voucher?.service_item?.id ?? null)
  const [partnerAccountId, setPartnerAccountId] = useState<number | null>(voucher?.expense_account?.id ?? null)
  // رد أمانة: the client's balance; on edit this voucher's own amount is in it already.
  const { data: depositBalance } = useClientDepositBalance(type === 'deposit_refund' ? partyId : null)
  const refundAvailable = type === 'deposit_refund' && depositBalance !== undefined && depositBalance !== null
    ? Number(depositBalance) + (voucher ? Number(voucher.amount ?? 0) : 0)
    : null
  const fixedService = voucher?.service_item ? (voucher.service_item.service ? localizedName(voucher.service_item.service) : `#${voucher.service_item.id}`) : null

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const missing: Record<string, string> = {}
    if (!cashAccountId) missing.cash_account_id = t('اختر الخزينة أو البنك أو المحفظة')
    if (!(Number(amount) > 0)) missing.amount = type === 'salary' ? t('لا يوجد صافي مستحق للموظف عن هذا الشهر') : t('أدخل المبلغ')
    if (type === 'employee_advance' && !advanceId) missing.employee_advance_id = t('اختر طلب السلفة')
    if (type !== 'general_expense' && type !== 'service_expense' && type !== 'employee_advance' && type !== 'vat_payment' && type !== 'zakat_payment' && type !== 'income_tax_payment' && type !== 'partner_withdrawal' && !partyId) missing.party = t('اختر الجهة')
    if ((type === 'general_expense' || type === 'service_expense') && !expenseAccountId) missing.expense_account_id = t('اختر حساب الصرف')
    if (type === 'service_expense' && !voucher && !serviceItemId) missing.shipment_service_item_id = t('اختر الخدمة')
    if (type === 'partner_withdrawal' && !voucher && !partnerAccountId) missing.partner_account_id = t('اختر الشريك')
    if (type === 'deposit_refund' && refundAvailable !== null && Number(amount) > refundAvailable) missing.amount = t('المبلغ أكبر من رصيد أمانات العميل')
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
    if (type === 'service_expense') {
      data.expense_account_id = expenseAccountId as number
      data.vehicle_id = vehicleId
      if (!voucher) data.shipment_service_item_id = serviceItemId as number
    }
    if (type === 'partner_withdrawal' && !voucher) data.partner_account_id = partnerAccountId as number
    if (type === 'deposit_refund' && !voucher) data.client_id = partyId as number

    save.mutate(
      { id: voucher?.id ?? null, data },
      { onSuccess: () => navigate(LIST), onError: (error: unknown) => setErrors(fieldErrors(error)) },
    )
  }

  const error = (field: string) => (errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null)

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="space-y-1">
        <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4 ltr:rotate-180" />
          {t('سندات الصرف')}
        </Link>
        <h1 className="text-xl font-bold text-slate-800">{voucher ? `${t('تعديل')} ${voucher.number} — ${meta.label}` : t('سند صرف جديد')}</h1>
        <p className="text-sm text-slate-500">{meta.journal}</p>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start" data-testid="payment-voucher-form">
        {/* what is paid: the type and its section, on the wide side */}
        <div className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          {voucher ? null : (
            <div className="space-y-4 border-b border-slate-100 pb-4">
              <VoucherTypeSelect value={type} creatable={creatable} />
              {isPayrollType(type) ? <PayrollSwitch value={type} creatable={creatable} /> : null}
            </div>
          )}
          {partyType ? (
            <PartyPaymentSection
              partyType={partyType}
              partyId={partyId}
              onPartyChange={setPartyId}
              fixedName={fixedName}
              voucherId={voucher?.id ?? null}
              amount={amount}
              onAmountChange={setAmount}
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
          {type === 'service_expense' ? (
            <ServiceExpenseSection
              shipment={serviceShipment}
              onShipmentChange={setServiceShipment}
              itemId={serviceItemId}
              onItemChange={setServiceItemId}
              fixedService={fixedService}
              accountId={expenseAccountId}
              onAccountChange={setExpenseAccountId}
              vehicleId={vehicleId}
              onVehicleChange={setVehicleId}
              errors={errors}
            />
          ) : null}
          {type === 'partner_withdrawal' ? (
            <PartnerWithdrawalSection
              partnerId={partnerAccountId}
              onPartnerChange={setPartnerAccountId}
              fixed={voucher !== null}
              amount={amount}
              voucherAmount={voucher?.amount ?? null}
              error={errors.partner_account_id}
            />
          ) : null}
          {type === 'deposit_refund' ? (
            <DepositRefundSection
              clientId={partyId}
              onClientChange={setPartyId}
              fixedName={fixedName}
              available={refundAvailable}
              amount={amount}
              onAmountChange={setAmount}
            />
          ) : null}
          {type === 'vat_payment' ? <VatPaymentSection voucherAmount={voucher?.amount ?? null} onPayAll={setAmount} /> : null}
          {type === 'zakat_payment' || type === 'income_tax_payment' ? <ZakatTaxPaymentSection kind={type} voucherAmount={voucher?.amount ?? null} onPayAll={setAmount} /> : null}
          {error('party')}
        </div>

        {/* how it is paid: beside the section on wide screens, under it otherwise */}
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 xl:sticky xl:top-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-1">
            <div className="space-y-2">
              <Label htmlFor="pv-date">{t('التاريخ')} <span className="text-red-500">*</span></Label>
              <FieldInput id="pv-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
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
                title={type === 'employee_advance' ? t('مبلغ السند هو مبلغ طلب السلفة') : type === 'salary' ? t('تُحسب صافي المرتب من الموارد البشرية') : undefined}
              />
              {error('amount')}
            </div>
            <div className="space-y-2">
              <Label htmlFor="pv-cash">{t('دُفع من')} <span className="text-red-500">*</span></Label>
              <AccountSelect id="pv-cash" kinds={PAYMENT_SOURCE_KINDS} value={cashAccountId} onChange={setCashAccountId} />
              {error('cash_account_id')}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-1">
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
              <FieldInput id="pv-file" type="file" className="py-2 file:me-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-xs file:font-medium file:text-slate-700" accept={ACCEPT} onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
              {error('attachment')}
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 xl:[&>button]:flex-1">
            <Button type="button" variant="outline" onClick={() => navigate(LIST)}>{t('إلغاء')}</Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
              {t('حفظ السند')}
            </Button>
          </div>
        </div>
      </form>
    </TransportListPageLayout>
  )
}

/** What the settled VAT periods still owe, with «سداد الكل». */
function VatPaymentSection({ voucherAmount, onPayAll }: { voucherAmount: string | null; onPayAll: (amount: string) => void }) {
  const { data, isLoading } = useVatDue(true)
  // editing: this voucher's own amount is owed again until it is saved
  const due = data ? (Number(data.due) + Number(voucherAmount ?? 0)).toFixed(2) : null

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3 text-sm">
      <p>
        {t('الضريبة المستحقة للهيئة من الفترات التي تمت تسويتها')}:{' '}
        {isLoading ? <Loader2 className="inline h-4 w-4 animate-spin" /> : <span dir="ltr" className="font-mono font-semibold">{formatMoney(due ?? '0')}</span>}
      </p>
      {due !== null && Number(due) > 0 ? (
        <Button type="button" size="sm" variant="outline" onClick={() => onPayAll(due)}>{t('سداد الكل')}</Button>
      ) : null}
    </div>
  )
}

/** What the posted years still owe in zakat or income tax, with «سداد الكل». */
function ZakatTaxPaymentSection({ kind, voucherAmount, onPayAll }: { kind: 'zakat_payment' | 'income_tax_payment'; voucherAmount: string | null; onPayAll: (amount: string) => void }) {
  const { data, isLoading } = useZakatDue(true)
  const owed = data ? (kind === 'zakat_payment' ? data.zakat : data.income_tax) : null
  // editing: this voucher's own amount is owed again until it is saved
  const due = owed !== null ? (Number(owed) + Number(voucherAmount ?? 0)).toFixed(2) : null

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3 text-sm">
      <p>
        {kind === 'zakat_payment' ? t('الزكاة المستحقة من السنوات المسجلة') : t('ضريبة الدخل المستحقة من السنوات المسجلة')}:{' '}
        {isLoading ? <Loader2 className="inline h-4 w-4 animate-spin" /> : <span dir="ltr" className="font-mono font-semibold">{formatMoney(due ?? '0')}</span>}
      </p>
      {due !== null && Number(due) > 0 ? (
        <Button type="button" size="sm" variant="outline" onClick={() => onPayAll(due)}>{t('سداد الكل')}</Button>
      ) : null}
    </div>
  )
}

/** The partner withdrawing (his current account) and his balance; above the balance is allowed, with a warning. */
function PartnerWithdrawalSection({ partnerId, onPartnerChange, fixed, amount, voucherAmount, error }: {
  partnerId: number | null
  onPartnerChange: (id: number | null) => void
  fixed: boolean
  amount: string
  voucherAmount: string | null
  error?: string
}) {
  const { data, isLoading } = usePartnersSummary()
  const partners = data?.partners ?? []
  const partner = partners.find((row) => row.id === partnerId) ?? null
  // editing: this voucher's own amount is back in the balance until it is saved
  const balance = partner ? Number(partner.balance) + Number(voucherAmount ?? 0) : null
  const above = balance !== null && Number(amount) > 0 && Number(amount) > balance

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="pv-partner">{t('الشريك')} <span className="text-red-500">*</span></Label>
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
        ) : (
          <SelectField
            id="pv-partner"
            className="md:w-1/2"
            disabled={fixed}
            options={partners.map((row) => ({ value: row.id, label: row.name, hint: row.code }))}
            value={partnerId}
            onChange={onPartnerChange}
            searchPlaceholder={t('ابحث بالاسم...')}
          />
        )}
        {error ? <p className="text-sm text-red-500">{error}</p> : null}
        {!isLoading && partners.length === 0 ? (
          <p className="text-sm text-slate-500">{t('لا توجد حسابات شركاء. أنشئ حساباً لكل شريك تحت «جاري الشركاء» في دليل الحسابات.')}</p>
        ) : null}
      </div>
      {balance !== null ? (
        <div className="rounded-lg bg-slate-50 p-3 text-sm" data-testid="partner-balance">
          {t('رصيد الشريك')}: <span dir="ltr" className={balance < 0 ? 'font-mono font-semibold text-red-600' : 'font-mono font-semibold'}>{formatMoney(balance.toFixed(2))}</span>
          {above ? <p className="mt-1 text-amber-700">{t('المبلغ أكبر من رصيد الشريك، فسيصبح حسابه مديناً.')}</p> : null}
        </div>
      ) : null}
    </div>
  )
}
