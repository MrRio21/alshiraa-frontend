import { formatDate } from '@/lib/formatDate'
import { useEffect, useState } from 'react'
import { ListTree } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { formatAmount } from '../shared/formatAmount'
import { TransportVehicleSelect } from '@/features/transport/components/shared/TransportVehicleSelect'
import { localizedName } from '@/i18n/locale'
import { SelectField } from '@/components/ui/select-field'
import { t } from '@/i18n/t'
import { useExpenseParties } from '../../hooks/useServiceExpenses'
import { useDriverStatement, useGeneralExpenseAccounts, useOpenInvoices, usePartyAdvances, usePayableAdvances, useVoucherParties } from '../../hooks/usePaymentVouchers'
import { usePayrollLine } from '../../hooks/usePayroll'
import { useShipmentServiceItems } from '../../hooks/useShipmentServices'
import type { PartyType } from '../../types/serviceExpense.type'
import type { PayableAdvance, PaymentVoucher, VoucherPartyOption } from '../../types/paymentVoucher.type'
import { AccountSelect } from '../expenses/AccountSelect'
import { fromCents, toCents } from '../expenses/expenseFormUtils'
import { LineLinkFields } from '../purchases/LineLinkFields'
import { PayrollDetailsDialog } from './PayrollDetailsDialog'

type Errors = Record<string, string>

function FieldError({ errors, field }: { errors: Errors; field: string }) {
  return errors[field] ? <p className="text-sm text-red-500">{errors[field]}</p> : null
}

function PartySelect({ id, label, options, value, onChange, fixedName }: {
  id: string
  label: string
  options: VoucherPartyOption[]
  value: number | null
  onChange: (id: number | null) => void
  fixedName: string | null
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label} <span className="text-red-500">*</span></Label>
      {fixedName !== null ? (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">{fixedName}</p>
      ) : (
        <SelectField
          id={id}
          options={options.map((option) => ({ value: option.id, label: option.name }))}
          value={value}
          onChange={onChange}
          searchPlaceholder={t('ابحث بالاسم...')}
        />
      )}
    </div>
  )
}

// ── carrier / supplier payment ───────────────────────────────────────

interface PartyPaymentProps {
  partyType: PartyType
  partyId: number | null
  onPartyChange: (id: number | null) => void
  fixedName: string | null
  voucherId: number | null
  amount: string
  onAmountChange: (amount: string) => void
  allocations: Record<number, string>
  onAllocationsChange: (allocations: Record<number, string>) => void
  errors: Errors
  /** A yard paying: its own suppliers, open invoices and advances. */
  yard?: { id: number | null; suppliers: VoucherPartyOption[] }
}

/** The party, then its open invoices: tick one or more and say how much each gets; the rest stays on account. */
export function PartyPaymentSection({ partyType, partyId, onPartyChange, fixedName, voucherId, amount, onAmountChange, allocations, onAllocationsChange, errors, yard }: PartyPaymentProps) {
  const { data: companyParties = [] } = useExpenseParties(partyType, fixedName === null && !yard)
  const parties = yard?.suppliers ?? companyParties
  // a yard's supplier waits for its yard: nothing is asked of transport's accounts
  const askedPartyId = yard && !yard.id ? null : partyId
  const { data: invoices = [], isLoading } = useOpenInvoices(partyType, askedPartyId, voucherId, yard?.id)
  const allocated = Object.values(allocations).reduce((sum, value) => sum + toCents(value), 0)
  const onAccount = toCents(amount) - allocated
  // a new payment: earlier money on account is applied from the invoice page, not here
  const { data: advances = [] } = usePartyAdvances(partyType, askedPartyId, voucherId === null, yard?.id)
  const advanced = advances.reduce((sum, advance) => sum + toCents(advance.unallocated), 0)

  const toggle = (invoiceId: number, remaining: string | null) => {
    const next = { ...allocations }
    if (invoiceId in next) delete next[invoiceId]
    else next[invoiceId] = remaining ?? ''
    onAllocationsChange(next)
  }

  return (
    <div className="space-y-4">
      <PartySelect
        id="pv-party"
        label={partyType === 'carrier' ? t('الناقل') : t('المورد العمومي')}
        options={parties}
        value={partyId}
        onChange={(id) => {
          onPartyChange(id)
          onAllocationsChange({})
        }}
        fixedName={fixedName}
      />
      <FieldError errors={errors} field={partyType === 'carrier' ? 'carrier_id' : 'supplier_id'} />

      {askedPartyId ? (
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-700">{t('الفواتير المفتوحة')}</p>
          {isLoading ? (
            <p className="text-sm text-slate-400">{t('جاري التحميل...')}</p>
          ) : invoices.length === 0 ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">{t('لا توجد فواتير مفتوحة؛ سيُسجل المبلغ دفعة تحت الحساب.')}</p>
          ) : (
            <table className="w-full text-sm" data-testid="open-invoices">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="w-8 py-1" />
                  <th className="py-1 text-start">{t('الفاتورة')}</th>
                  <th className="py-1 text-start">{t('التاريخ')}</th>
                  <th className="py-1 text-start">{t('الإجمالي')}</th>
                  <th className="py-1 text-start">{t('المتبقي')}</th>
                  <th className="py-1 text-start">{t('المسدد بالسند')}</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => {
                  const selected = invoice.id in allocations
                  const position = Object.keys(allocations).indexOf(String(invoice.id))
                  return (
                    <tr key={invoice.id} className="border-t border-slate-100">
                      <td className="py-1.5">
                        <input type="checkbox" aria-label={`${t('سداد')} ${invoice.number}`} checked={selected} onChange={() => toggle(invoice.id, invoice.remaining_amount)} />
                      </td>
                      <td className="py-1.5 font-mono">
                        {invoice.number}
                        {invoice.supplier_invoice_number ? <span className="ms-1 text-xs text-slate-500">({invoice.supplier_invoice_number})</span> : null}
                      </td>
                      <td className="py-1.5 text-xs text-slate-600">{formatDate(invoice.invoice_date)}</td>
                      <td className="py-1.5 font-mono" dir="ltr">{invoice.total === null ? '—' : formatAmount(invoice.total)}</td>
                      <td className="py-1.5 font-mono font-semibold" dir="ltr">{invoice.remaining_amount === null ? '—' : formatAmount(invoice.remaining_amount)}</td>
                      <td className="py-1.5">
                        {selected ? (
                          <NumberInput
                            aria-label={`${t('مبلغ')} ${invoice.number}`}
                            value={allocations[invoice.id]}
                            onValueChange={(value) => onAllocationsChange({ ...allocations, [invoice.id]: value })}
                            className="h-8 w-32"
                          />
                        ) : null}
                        {position >= 0 ? <FieldError errors={errors} field={`allocations.${position}.amount`} /> : null}
                        {position >= 0 ? <FieldError errors={errors} field={`allocations.${position}.purchase_invoice_id`} /> : null}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-slate-50 px-3 py-2 text-sm" data-testid="allocation-summary">
            <span>{t('على الفواتير')}: <b dir="ltr" className="font-mono">{formatAmount(fromCents(allocated))}</b></span>
            <span className={onAccount < 0 ? 'text-red-600' : ''}>
              {t('تحت الحساب')}: <b dir="ltr" className="font-mono">{formatAmount(fromCents(onAccount))}</b>
            </span>
            {allocated > 0 && allocated !== toCents(amount) ? (
              <button
                type="button"
                className="ms-auto rounded-lg border border-navy-200 bg-white px-2 py-1 text-xs font-medium text-navy-700 hover:bg-navy-50"
                onClick={() => onAmountChange(fromCents(allocated))}
              >
                {t('المبلغ = مجموع الفواتير المختارة')}
              </button>
            ) : null}
          </div>
          {advanced > 0 ? (
            <p className="rounded-lg bg-teal-50 px-3 py-2 text-xs text-teal-800" data-testid="party-advances-hint">
              {t('لهذه الجهة دفعات مقدمة لم تُخصم من فواتير بقيمة {{amount}}؛ تُخصم من صفحة الفاتورة.', { amount: formatAmount(fromCents(advanced)) })}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

// ── salary ────────────────────────────────────────────────────────────

export function SalarySection({ employeeId, onEmployeeChange, fixedName, month, onMonthChange, voucher, onNetChange, errors }: {
  employeeId: number | null
  onEmployeeChange: (id: number | null) => void
  fixedName: string | null
  month: string
  onMonthChange: (month: string) => void
  voucher: PaymentVoucher | null
  onNetChange: (net: string) => void
  errors: Errors
}) {
  const { data: employees = [] } = useVoucherParties('salary', fixedName === null)
  // a saved salary keeps its computed breakdown; a new one is computed by the server from HR
  const { data: line, isFetching } = usePayrollLine(employeeId, month, voucher === null)
  const breakdown = voucher
    ? { salary: voucher.salary_amount, allowance: voucher.allowance_amount, deduction: voucher.advance_deduction, net: voucher.amount, carried: null, paid: null }
    : line
      ? { salary: line.salary, allowance: line.allowance, deduction: line.advance_deduction, net: line.net, carried: line.advance_carried, paid: line.paid_voucher }
      : null
  const net = breakdown?.net ?? ''
  const [detailsOpen, setDetailsOpen] = useState(false)

  useEffect(() => {
    if (voucher === null) onNetChange(line && line.payable ? line.net : '')
  }, [voucher, line, onNetChange])

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <PartySelect id="pv-employee" label={t('الموظف')} options={employees} value={employeeId} onChange={onEmployeeChange} fixedName={fixedName} />
          <FieldError errors={errors} field="employee_id" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pv-month">{t('عن شهر')} <span className="text-red-500">*</span></Label>
          <input id="pv-month" type="month" className="input w-full" value={month} disabled={voucher !== null} onChange={(event) => onMonthChange(event.target.value)} />
          <FieldError errors={errors} field="salary_month" />
        </div>
      </div>
      {employeeId && breakdown ? (
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 p-3 text-sm md:grid-cols-4" data-testid="salary-breakdown">
          <div>
            <p className="text-xs text-slate-500">{t('المرتب (بعد إضافات وخصومات الموارد البشرية)')}</p>
            <p dir="ltr" className="font-mono font-semibold">{formatAmount(breakdown.salary ?? '0')}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('رد السائق')}</p>
            <p dir="ltr" className="font-mono font-semibold text-emerald-700">{formatAmount(breakdown.allowance ?? '0')}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('خصم أقساط السلف')}</p>
            <p dir="ltr" className="font-mono font-semibold text-amber-700">{formatAmount(breakdown.deduction ?? '0')}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('الصافي')}</p>
            <p dir="ltr" className="font-mono font-bold text-slate-800">{formatAmount(net || '0')}</p>
          </div>
          {breakdown.carried && Number(breakdown.carried) > 0 ? (
            <p className="col-span-full text-xs text-amber-700">
              {t('المتبقي من الأقساط سيُرحَّل للشهر القادم:')} <span dir="ltr" className="font-mono">{formatAmount(breakdown.carried)}</span>
            </p>
          ) : null}
          {breakdown.paid ? (
            <p className="col-span-full text-xs text-red-600">{t('صُرف مرتب هذا الشهر بسند')} <span dir="ltr" className="font-mono">{breakdown.paid.number}</span></p>
          ) : null}
          {line?.missing_contract ? (
            <p className="col-span-full text-xs text-red-600">{t('لا يوجد عقد ساري للموظف في هذا الشهر، فلا يُصرف له مرتب. أضف عقداً من الموارد البشرية.')}</p>
          ) : null}
          {voucher === null && line ? (
            <div className="col-span-full flex justify-end border-t border-slate-100 pt-2">
              <button
                type="button"
                className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-navy-700 hover:bg-navy-50"
                onClick={() => setDetailsOpen(true)}
              >
                <ListTree className="h-3.5 w-3.5" aria-hidden />
                {t('عرض التفاصيل')}
              </button>
            </div>
          ) : null}
        </div>
      ) : employeeId && !isFetching && voucher === null ? (
        <p className="text-sm text-slate-500">{t('لا يوجد مستحق للموظف عن هذا الشهر.')}</p>
      ) : null}
      {employeeId && line ? (
        <PayrollDetailsDialog employeeId={employeeId} month={month} line={line} open={detailsOpen} onClose={() => setDetailsOpen(false)} />
      ) : null}
    </div>
  )
}

// ── driver advance / settlement ──────────────────────────────────────

export function DriverSection({ settlement, driverId, onDriverChange, fixedName, voucherId, onPayBalance, errors }: {
  settlement: boolean
  driverId: number | null
  onDriverChange: (id: number | null) => void
  fixedName: string | null
  voucherId: number | null
  onPayBalance: (balance: string) => void
  errors: Errors
}) {
  const { data: drivers = [] } = useVoucherParties('driver', fixedName === null)
  const { data: statement } = useDriverStatement(driverId, voucherId)
  const balance = statement ? Number(statement.balance) : 0

  return (
    <div className="space-y-3">
      <PartySelect id="pv-driver" label={t('السائق')} options={drivers} value={driverId} onChange={onDriverChange} fixedName={fixedName} />
      <FieldError errors={errors} field="driver_id" />
      {statement ? (
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 p-3 text-sm" data-testid="driver-statement">
          <div>
            <p className="text-xs text-slate-500">{t('له (رد السائق)')}</p>
            <p dir="ltr" className="font-mono font-semibold text-emerald-700">{formatAmount(statement.owed)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('عليه (سلف ومصروفات له)')}</p>
            <p dir="ltr" className="font-mono font-semibold text-amber-700">{formatAmount(statement.taken)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('الصافي')}</p>
            <p dir="ltr" className={`font-mono font-bold ${balance < 0 ? 'text-red-600' : 'text-slate-800'}`}>{formatAmount(statement.balance)}</p>
          </div>
          {settlement && balance > 0 ? (
            <button type="button" className="col-span-3 justify-self-start text-sm text-sky-700 hover:underline" onClick={() => onPayBalance(statement.balance)}>
              {t('صرف الصافي بالكامل')}
            </button>
          ) : null}
          {settlement && balance <= 0 ? (
            <p className="col-span-3 text-xs text-slate-500">{t('لا توجد مستحقات للسائق حالياً. يُسجل رد السائق عند إصدار فاتورة العميل.')}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

// ── advance (HR request) ─────────────────────────────────────────────

/** Pick an HR advance request; the voucher pays exactly its amount. Edit: the request is fixed. */
export function EmployeeAdvanceSection({ advanceId, onAdvanceChange, voucher, errors, yard }: {
  advanceId: number | null
  onAdvanceChange: (advance: PayableAdvance | null) => void
  voucher: PaymentVoucher | null
  errors: Errors
  /** A yard paying: its own employees' requests, once it is chosen. */
  yard?: { id: number | null }
}) {
  const { data: advances = [], isLoading } = usePayableAdvances(voucher === null && (!yard || yard.id !== null), yard?.id)
  const selected = advances.find((advance) => advance.id === advanceId) ?? null
  const fixed = voucher?.employee_advance ?? null
  const options = advances.map((advance) => ({
    id: advance.id,
    name: [advance.number, advance.employee?.name, advance.amount ? formatAmount(advance.amount) : null].filter(Boolean).join(' — '),
  }))

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="pv-advance">{t('طلب السلفة')} <span className="text-red-500">*</span></Label>
        {fixed ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">
            {[fixed.number, voucher?.party?.name_ar].filter(Boolean).join(' — ')}
          </p>
        ) : (
          <SelectField
            id="pv-advance"
            options={options.map((option) => ({ value: option.id, label: option.name }))}
            loading={isLoading}
            value={advanceId}
            onChange={(id) => onAdvanceChange(advances.find((advance) => advance.id === id) ?? null)}
            placeholder={t('— اختر طلب سلفة من الموارد البشرية —')}
            searchPlaceholder={t('ابحث برقم الطلب أو الموظف...')}
          />
        )}
        <FieldError errors={errors} field="employee_advance_id" />
        {!fixed && !isLoading && advances.length === 0 ? (
          <p className="text-xs text-slate-500">{t('لا توجد طلبات سلف بانتظار الصرف. يُنشأ الطلب من الموارد البشرية.')}</p>
        ) : null}
      </div>
      {selected ? (
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 p-3 text-sm md:grid-cols-4" data-testid="advance-details">
          <div>
            <p className="text-xs text-slate-500">{t('الموظف')}</p>
            <p className="font-medium text-slate-800">{selected.employee?.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('المبلغ')}</p>
            <p dir="ltr" className="font-mono font-semibold">{formatAmount(selected.amount ?? '0')}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('الأقساط')}</p>
            <p>{selected.installments_count} {t('من')} <span dir="ltr">{formatDate(selected.start_month)}</span></p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('السبب')}</p>
            <p className="text-slate-700">{selected.reason ?? '—'}</p>
          </div>
        </div>
      ) : null}
    </div>
  )
}

// ── general expense ──────────────────────────────────────────────────

export interface ExpenseLink {
  shipmentId: number | null
  shipmentLabel: string | null
  tripId: number | null
}

export function GeneralExpenseSection({ accountId, onAccountChange, link, onLinkChange, vehicleId, onVehicleChange, errors }: {
  accountId: number | null
  onAccountChange: (id: number | null) => void
  link: ExpenseLink
  onLinkChange: (link: ExpenseLink) => void
  vehicleId: number | null
  onVehicleChange: (id: number | null) => void
  errors: Errors
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="pv-expense-account">{t('حساب الصرف')} <span className="text-red-500">*</span></Label>
        <GeneralExpenseAccountSelect value={accountId} onChange={onAccountChange} />
        <FieldError errors={errors} field="expense_account_id" />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label>{t('ربط بشحنة / رحلة (اختياري)')}</Label>
        <LineLinkFields shipmentId={link.shipmentId} shipmentLabel={link.shipmentLabel} tripId={link.tripId} onChange={onLinkChange} size="md" />
        <FieldError errors={errors} field="transport_trip_id" />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label>{t('المركبة (اختياري)')}</Label>
        <TransportVehicleSelect value={vehicleId} onChange={(id) => onVehicleChange(id)} placeholder={t('— بدون مركبة (أو مركبة الرحلة) —')} />
        <FieldError errors={errors} field="vehicle_id" />
      </div>
    </div>
  )
}

/**
 * The shipment, then one of its services (with what is left of it). On
 * edit the service is fixed. The vehicle defaults to the service's trip.
 */
export function ServiceExpenseSection({ shipment, onShipmentChange, itemId, onItemChange, fixedService, accountId, onAccountChange, vehicleId, onVehicleChange, errors }: {
  shipment: { id: number; label: string } | null
  onShipmentChange: (shipment: { id: number; label: string } | null) => void
  itemId: number | null
  onItemChange: (id: number | null) => void
  fixedService: string | null
  accountId: number | null
  onAccountChange: (id: number | null) => void
  vehicleId: number | null
  onVehicleChange: (id: number | null) => void
  errors: Errors
}) {
  const { data: items, isLoading } = useShipmentServiceItems(fixedService === null ? shipment?.id ?? 0 : 0)
  const services = (items ?? []).filter((item) => !item.is_cancelled)

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {fixedService !== null ? (
        <div className="space-y-1 md:col-span-2 text-sm">
          <p className="text-slate-500">{t('الخدمة')}</p>
          <p className="font-medium text-slate-800">
            <span className="font-mono">{shipment?.label}</span> — {fixedService}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <Label>{t('الشحنة')} <span className="text-red-500">*</span></Label>
            <LineLinkFields
              shipmentId={shipment?.id ?? null}
              shipmentLabel={shipment?.label ?? null}
              tripId={null}
              withTrip={false}
              size="md"
              onChange={(link) => {
                onShipmentChange(link.shipmentId === null ? null : { id: link.shipmentId, label: link.shipmentLabel ?? '' })
                onItemChange(null)
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pv-service-item">{t('الخدمة')} <span className="text-red-500">*</span></Label>
            <SelectField
              id="pv-service-item"
              options={services.map((item) => ({
                value: item.id,
                label: item.service ? localizedName(item.service) : `#${item.id}`,
                hint: [
                  item.trip ? `${t('على الرحلة')} ${item.trip.trip_number}` : t('على الشحنة'),
                  item.available_amount != null ? `${t('المتاح')} ${formatAmount(item.available_amount)}` : null,
                ].filter(Boolean).join(' · '),
              }))}
              value={itemId}
              disabled={!shipment}
              loading={isLoading}
              onChange={onItemChange}
              placeholder={shipment ? t('— اختر الخدمة —') : t('— اختر الشحنة أولاً —')}
            />
            {shipment && !isLoading && services.length === 0 ? <p className="text-xs text-slate-500">{t('هذه الشحنة ليس عليها خدمات')}</p> : null}
            <FieldError errors={errors} field="shipment_service_item_id" />
          </div>
        </>
      )}
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="pv-expense-account">{t('حساب الصرف')} <span className="text-red-500">*</span></Label>
        <AccountSelect id="pv-expense-account" kinds={['expense']} value={accountId} onChange={onAccountChange} />
        <FieldError errors={errors} field="expense_account_id" />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label>{t('المركبة (اختياري)')}</Label>
        <TransportVehicleSelect value={vehicleId} onChange={(id) => onVehicleChange(id)} placeholder={t('— مركبة رحلة الخدمة —')} />
        <FieldError errors={errors} field="vehicle_id" />
      </div>
    </div>
  )
}

/** Everyday expense accounts; the ones with a screen of their own are not offered. */
function GeneralExpenseAccountSelect({ value, onChange }: { value: number | null; onChange: (id: number | null) => void }) {
  const { data: options = [], isLoading } = useGeneralExpenseAccounts()

  return (
    <SelectField
      id="pv-expense-account"
      options={options.map((option) => ({ value: option.id, label: option.name }))}
      value={value}
      loading={isLoading}
      onChange={onChange}
      placeholder={t('— اختر الحساب —')}
      searchPlaceholder={t('ابحث برقم الحساب أو اسمه...')}
    />
  )
}
