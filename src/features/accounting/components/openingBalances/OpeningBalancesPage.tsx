import { formatDate } from '@/lib/formatDate'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Plus, Trash2, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldInput } from '@/components/ui/field-input'
import { SelectField } from '@/components/ui/select-field'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { FIXED_ASSETS_INDEX, OPENING_BALANCES_MANAGE } from '../../constants/permissions'
import { AccountSelect } from '../expenses/AccountSelect'
import { today } from '../expenses/expenseFormUtils'
import { formatAmount } from '../shared/formatAmount'
import { useExpenseParties } from '../../hooks/useServiceExpenses'
import { useAddOpeningItem, useCancelOpeningItem, useOpeningBalances, useOpeningPartyOptions, useSaveOpeningAccounts } from '../../hooks/useOpeningBalances'
import type { AccountKind, AccountType } from '../../types/account.type'
import type { PartyType } from '../../types/serviceExpense.type'
import type {
  OpeningAccountLine,
  OpeningBalancesOverview,
  OpeningCancelKind,
  OpeningInvoiceInput,
  OpeningMode,
  OpeningParty,
  OpeningPartyOption,
} from '../../types/openingBalance.type'
import { inSide, sideName, sidePayload, useOpeningSideChoice, type OpeningSide, type OpeningSideFilter } from './openingSide'
import { OpeningSideField, OpeningSideFilterField } from './OpeningSideFields'

/** Opening balances sit on balance-sheet accounts only; revenue and expenses start at zero. */
const ACCOUNT_KINDS: AccountKind[] = ['general', 'cash_box', 'bank', 'wallet', 'partner_current']
const ACCOUNT_TYPES: AccountType[] = ['asset', 'liability', 'equity']

function Money({ value, bold }: { value: string | number; bold?: boolean }) {
  return (
    <span dir="ltr" className={cn('whitespace-nowrap font-mono tabular-nums', bold && 'font-semibold')}>
      {formatAmount(value)}
    </span>
  )
}

function partyName(party: OpeningParty | null): string {
  return party?.name_ar ?? '—'
}

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
        <p className="text-sm text-slate-500">{hint}</p>
      </div>
      {children}
    </section>
  )
}

/**
 * الأرصدة الافتتاحية: the balances when the company starts using the
 * system, all dated the day the first one is saved. Accounts (treasury,
 * banks, partners…) are one entry; clients and suppliers/carriers are
 * open invoices or one balance each; client deposits are opening deposits;
 * drivers have a balance on drivers payable and employees an opening advance
 * whose installments payroll deducts.
 */
export function OpeningBalancesPage() {
  const { data, isLoading } = useOpeningBalances()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canManage = hasPermission(OPENING_BALANCES_MANAGE)
  const [cancelling, setCancelling] = useState<{ kind: OpeningCancelKind; id: number; number: string } | null>(null)
  const [sideFilter, setSideFilter] = useState<OpeningSideFilter>('all')

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="space-y-1">
        <h1 className="text-xl font-bold text-slate-800">{t('الأرصدة الافتتاحية')}</h1>
        <p className="text-sm text-slate-500">
          {t('أرصدة الشركة عند بدء العمل على النظام. تُسجل جميعها بتاريخ واحد هو يوم تسجيل أول رصيد، ويُرحَّل الفرق إلى حساب «أرصدة افتتاحية».')}
        </p>
        <p className="text-sm font-medium text-slate-700" data-testid="opening-date">
          {data?.opening_date ? (
            <>
              {t('تاريخ الأرصدة الافتتاحية:')} <span dir="ltr" className="whitespace-nowrap font-mono">{formatDate(data.opening_date)}</span>
            </>
          ) : (
            t('سيُحدد التاريخ مع أول رصيد تسجله.')
          )}
        </p>
      </div>

      {isLoading || !data ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      ) : (
        <>
          <AccountsSection key={accountsKey(data.accounts)} lines={data.accounts} canManage={canManage} />
          <OpeningSideFilterField data={data} value={sideFilter} onChange={setSideFilter} />
          <ClientsSection sideFilter={sideFilter} data={data} canManage={canManage} onCancel={setCancelling} />
          <PartiesSection sideFilter={sideFilter} data={data} canManage={canManage} onCancel={setCancelling} />
          <DepositsSection sideFilter={sideFilter} data={data} canManage={canManage} onCancel={setCancelling} />
          <DriversSection data={data} canManage={canManage} onCancel={setCancelling} />
          <AdvancesSection data={data} canManage={canManage} onCancel={setCancelling} />
          {hasPermission(FIXED_ASSETS_INDEX) ? (
            <p className="text-sm text-slate-600">
              {t('الأصول الثابتة التي اشترتها الشركة سابقاً تُسجل برصيدها الافتتاحي من')}{' '}
              <Link to="/accounting/fixed-assets" className="font-medium text-navy-700 underline">
                {t('صفحة الأصول الثابتة')}
              </Link>
              .
            </p>
          ) : null}
        </>
      )}

      {cancelling ? <CancelDialog item={cancelling} onClose={() => setCancelling(null)} /> : null}
    </TransportListPageLayout>
  )
}

function accountsKey(lines: OpeningAccountLine[]): string {
  return lines.map((line) => `${line.account_id}:${line.debit}:${line.credit}`).join('|')
}

interface AccountRow {
  key: number
  account_id: number | null
  debit: string
  credit: string
}

function toRows(lines: OpeningAccountLine[]): AccountRow[] {
  const zero = (value: string) => (Number(value) > 0 ? value : '')
  return lines.map((line, index) => ({ key: index, account_id: line.account_id, debit: zero(line.debit), credit: zero(line.credit) }))
}

function AccountsSection({ lines, canManage }: { lines: OpeningAccountLine[]; canManage: boolean }) {
  const [rows, setRows] = useState<AccountRow[]>(() => (lines.length ? toRows(lines) : [{ key: 0, account_id: null, debit: '', credit: '' }]))
  const save = useSaveOpeningAccounts()
  const totalDebit = rows.reduce((sum, row) => sum + (Number(row.debit) || 0), 0)
  const totalCredit = rows.reduce((sum, row) => sum + (Number(row.credit) || 0), 0)
  const difference = totalDebit - totalCredit
  const update = (key: number, patch: Partial<AccountRow>) => setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)))
  const filled = rows.filter((row) => row.account_id !== null)

  const submit = () => {
    save.mutate(
      filled.map((row) => ({
        account_id: row.account_id as number,
        ...(Number(row.debit) > 0 ? { debit: row.debit } : {}),
        ...(Number(row.credit) > 0 ? { credit: row.credit } : {}),
      })),
    )
  }

  return (
    <Section
      title={t('أرصدة الحسابات')}
      hint={t('الخزائن والبنوك والمحافظ وجاري الشركاء وأي حساب أصول أو خصوم أو حقوق ملكية. كل حساب مدين أو دائن. تُسجل أرصدة العملاء والموردين والناقلين والأمانات والسائقين وسلف الموظفين في أقسامها أدناه.')}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="p-2 text-start font-medium">{t('الحساب')}</th>
              <th className="w-40 p-2 text-start font-medium">{t('مدين')}</th>
              <th className="w-40 p-2 text-start font-medium">{t('دائن')}</th>
              {canManage ? <th className="w-10 p-2" /> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.key} className="border-b border-slate-100">
                <td className="p-2">
                  {canManage ? (
                    <AccountSelect
                      id={`opening-account-${index}`}
                      kinds={ACCOUNT_KINDS}
                      types={ACCOUNT_TYPES}
                      value={row.account_id}
                      onChange={(id) => update(row.key, { account_id: id })}
                    />
                  ) : (
                    lines[index]?.account?.name_ar ?? '—'
                  )}
                </td>
                <td className="p-2">
                  <NumberInput
                    aria-label={`${t('مدين')} ${index + 1}`}
                    value={row.debit}
                    disabled={!canManage}
                    onValueChange={(value) => update(row.key, { debit: value, credit: value ? '' : row.credit })}
                  />
                </td>
                <td className="p-2">
                  <NumberInput
                    aria-label={`${t('دائن')} ${index + 1}`}
                    value={row.credit}
                    disabled={!canManage}
                    onValueChange={(value) => update(row.key, { credit: value, debit: value ? '' : row.debit })}
                  />
                </td>
                {canManage ? (
                  <td className="p-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={t('حذف السطر')}
                      onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}
                    >
                      <Trash2 className="h-4 w-4 text-slate-400" />
                    </Button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="text-slate-700">
              <td className="p-2 font-medium">{t('الإجمالي')}</td>
              <td className="p-2"><Money value={totalDebit} bold /></td>
              <td className="p-2"><Money value={totalCredit} bold /></td>
              {canManage ? <td /> : null}
            </tr>
            <tr className="text-slate-500" data-testid="opening-difference">
              <td className="p-2">{t('الفرق على حساب «أرصدة افتتاحية»')}</td>
              <td className="p-2">{difference < 0 ? <Money value={-difference} /> : null}</td>
              <td className="p-2">{difference > 0 ? <Money value={difference} /> : null}</td>
              {canManage ? <td /> : null}
            </tr>
          </tfoot>
        </table>
      </div>
      {canManage ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setRows((current) => [...current, { key: Math.max(-1, ...current.map((row) => row.key)) + 1, account_id: null, debit: '', credit: '' }])}
          >
            <Plus className="h-4 w-4" />
            {t('إضافة حساب')}
          </Button>
          <Button type="button" onClick={submit} disabled={save.isPending}>
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('حفظ أرصدة الحسابات')}
          </Button>
        </div>
      ) : null}
    </Section>
  )
}

interface InvoiceFields {
  mode: OpeningMode
  reference: string
  invoice_date: string
  due_date: string
  amount: string
}

const EMPTY_FIELDS: InvoiceFields = { mode: 'invoice', reference: '', invoice_date: '', due_date: '', amount: '' }

function invoicePayload(fields: InvoiceFields): OpeningInvoiceInput {
  if (fields.mode === 'balance') return { mode: 'balance', amount: fields.amount }
  return {
    mode: 'invoice',
    reference: fields.reference,
    invoice_date: fields.invoice_date,
    ...(fields.due_date ? { due_date: fields.due_date } : {}),
    amount: fields.amount,
  }
}

/** The two ways to enter what a party owes or is owed: open invoices, or one balance. */
function InvoiceFieldsForm({ id, fields, onChange, maxDate, referenceLabel }: {
  id: string
  fields: InvoiceFields
  onChange: (fields: InvoiceFields) => void
  maxDate: string
  referenceLabel: string
}) {
  const set = (patch: Partial<InvoiceFields>) => onChange({ ...fields, ...patch })
  return (
    <>
      <div className="flex flex-wrap gap-2 md:col-span-2" role="radiogroup" aria-label={t('طريقة التسجيل')}>
        {(
          [
            ['invoice', t('فواتير مفتوحة'), t('كل فاتورة على حدة برقمها وتاريخها وتاريخ استحقاقها')],
            ['balance', t('رصيد واحد'), t('المبلغ كله رقم واحد بتاريخ الأرصدة الافتتاحية')],
          ] as const
        ).map(([mode, label, description]) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={fields.mode === mode}
            onClick={() => set({ mode })}
            className={cn(
              'rounded-lg border px-3 py-2 text-start text-sm',
              fields.mode === mode ? 'border-navy-600 bg-navy-50 text-navy-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
            )}
          >
            <span className="block font-medium">{label}</span>
            <span className="block text-xs text-slate-500">{description}</span>
          </button>
        ))}
      </div>
      {fields.mode === 'invoice' ? (
        <>
          <div className="space-y-1">
            <Label htmlFor={`${id}-reference`}>{referenceLabel}</Label>
            <FieldInput id={`${id}-reference`} dir="ltr" value={fields.reference} onChange={(event) => set({ reference: event.target.value })} />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-date`}>{t('تاريخ الفاتورة')}</Label>
            <FieldInput id={`${id}-date`} type="date" max={maxDate} value={fields.invoice_date} onChange={(event) => set({ invoice_date: event.target.value })} />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-due`}>{t('تاريخ الاستحقاق (اختياري)')}</Label>
            <FieldInput id={`${id}-due`} type="date" min={fields.invoice_date || undefined} value={fields.due_date} onChange={(event) => set({ due_date: event.target.value })} />
          </div>
        </>
      ) : null}
      <div className="space-y-1">
        <Label htmlFor={`${id}-amount`}>{fields.mode === 'invoice' ? t('المتبقي على الفاتورة') : t('الرصيد')}</Label>
        <NumberInput id={`${id}-amount`} value={fields.amount} onValueChange={(amount) => set({ amount })} />
      </div>
    </>
  )
}

function CancelButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Button type="button" variant="ghost" size="sm" aria-label={label} onClick={onClick}>
      <XCircle className="h-4 w-4 text-red-500" />
    </Button>
  )
}

function StatusCell({ cancelled }: { cancelled: boolean }) {
  return cancelled ? <span className="text-xs text-slate-400">{t('ملغي')}</span> : <span className="text-xs text-emerald-700">{t('ساري')}</span>
}

interface SideSectionProps extends ListSectionProps {
  sideFilter: OpeningSideFilter
}

interface ListSectionProps {
  data: OpeningBalancesOverview
  canManage: boolean
  onCancel: (item: { kind: OpeningCancelKind; id: number; number: string }) => void
}

function ClientsSection({ data, canManage, onCancel, sideFilter }: SideSectionProps) {
  const [pickedSide, setPickedSide] = useState<OpeningSide | null>(null)
  const side = useOpeningSideChoice(pickedSide, canManage)
  const [clientId, setClientId] = useState<number | null>(null)
  const [fields, setFields] = useState<InvoiceFields>(EMPTY_FIELDS)
  const add = useAddOpeningItem()
  const submit = () => {
    if (clientId === null || side === null) return
    add.mutate({ kind: 'clients', client_id: clientId, ...sidePayload(side), ...invoicePayload(fields) }, { onSuccess: () => setFields({ ...EMPTY_FIELDS, mode: fields.mode }) })
  }

  return (
    <Section
      title={t('أرصدة العملاء')}
      hint={t('المستحق على العملاء عند البداية. سجّل فواتيرهم المفتوحة واحدة تلو الأخرى لتظهر أعمار الديون بشكل صحيح، أو رصيداً واحداً لكل عميل. تُحصَّل بسند القبض مثل أي فاتورة، ورصيد الساحة يُحصَّل من حسابات الساحات.')}
    >
      {canManage ? (
        <div className="grid gap-3 md:grid-cols-2" data-testid="opening-client-form">
          <div className="space-y-1">
            <Label>{t('العميل')}</Label>
            <ClientSelect value={clientId} onChange={setClientId} />
          </div>
          <OpeningSideField id="opening-client-side" value={pickedSide} onChange={setPickedSide} />
          <InvoiceFieldsForm id="opening-client" fields={fields} onChange={setFields} maxDate={data.opening_date ?? today()} referenceLabel={t('رقم الفاتورة')} />
          <div className="flex items-end">
            <Button type="button" onClick={submit} disabled={clientId === null || side === null || !fields.amount || add.isPending}>
              {t('تسجيل رصيد العميل')}
            </Button>
          </div>
        </div>
      ) : null}
      <ItemsTable
        empty={t('لا توجد أرصدة عملاء')}
        heads={[t('الرقم'), t('العميل'), t('النقل أو الساحة'), t('رقم الفاتورة'), t('التاريخ'), t('الاستحقاق'), t('المبلغ'), t('تم التحصيل'), t('الحالة')]}
        canManage={canManage}
        rows={data.client_invoices.filter(inSide(sideFilter)).map((invoice) => ({
          id: invoice.id,
          cells: [
            <span key="n" dir="ltr" className="whitespace-nowrap font-mono">{invoice.number}</span>,
            partyName(invoice.client),
            sideName(invoice.yard),
            invoice.reference ?? '—',
            <span key="d" dir="ltr" className="whitespace-nowrap font-mono">{formatDate(invoice.invoice_date)}</span>,
            <span key="u" dir="ltr" className="whitespace-nowrap font-mono">{formatDate(invoice.due_date)}</span>,
            <Money key="a" value={invoice.amount} />,
            <Money key="c" value={invoice.collected_amount} />,
            <StatusCell key="s" cancelled={invoice.status === 'cancelled'} />,
          ],
          cancel:
            invoice.status === 'issued' && Number(invoice.collected_amount) === 0
              ? () => onCancel({ kind: 'client-invoices', id: invoice.id, number: invoice.number })
              : null,
        }))}
      />
    </Section>
  )
}

function PartiesSection({ data, canManage, onCancel, sideFilter }: SideSectionProps) {
  const [pickedSide, setPickedSide] = useState<OpeningSide | null>(null)
  const side = useOpeningSideChoice(pickedSide, canManage)
  const [partyType, setPartyType] = useState<PartyType>('supplier')
  const [partyId, setPartyId] = useState<number | null>(null)
  const [fields, setFields] = useState<InvoiceFields>(EMPTY_FIELDS)
  const { data: parties = [] } = useExpenseParties(partyType, canManage)
  const add = useAddOpeningItem()
  // carriers work for transport only
  const needsSide = partyType === 'supplier' && side === null
  const submit = () => {
    if (partyId === null || needsSide) return
    add.mutate(
      { kind: 'parties', party_type: partyType, party_id: partyId, ...(partyType === 'supplier' ? sidePayload(side) : {}), ...invoicePayload(fields) },
      { onSuccess: () => setFields({ ...EMPTY_FIELDS, mode: fields.mode }) },
    )
  }

  return (
    <Section
      title={t('أرصدة الموردين والناقلين')}
      hint={t('المستحق على الشركة للموردين والناقلين عند البداية: فواتيرهم المفتوحة واحدة تلو الأخرى، أو رصيد واحد لكل جهة. تُسدَّد بسند الصرف مثل أي فاتورة مشتريات، ورصيد الساحة يُسدَّد من حسابات الساحات.')}
    >
      {canManage ? (
        <div className="grid gap-3 md:grid-cols-2" data-testid="opening-party-form">
          <div className="space-y-1">
            <Label htmlFor="opening-party-type">{t('النوع')}</Label>
            <SelectField<PartyType>
              allowEmpty={false}
              id="opening-party-type"
              options={[
                { value: 'supplier', label: t('مورد') },
                { value: 'carrier', label: t('ناقل') },
              ]}
              value={partyType}
              onChange={(next) => {
                if (!next) return
                setPartyType(next)
                setPartyId(null)
              }}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="opening-party">{partyType === 'carrier' ? t('الناقل') : t('المورد')}</Label>
            <SelectField
              id="opening-party"
              allowEmpty
              placeholder={t('— اختر —')}
              options={parties.map((party) => ({ value: party.id, label: party.name }))}
              value={partyId}
              onChange={setPartyId}
            />
          </div>
          {partyType === 'supplier' ? <OpeningSideField id="opening-party-side" value={pickedSide} onChange={setPickedSide} /> : null}
          <InvoiceFieldsForm id="opening-party" fields={fields} onChange={setFields} maxDate={data.opening_date ?? today()} referenceLabel={t('رقم فاتورة المورد')} />
          <div className="flex items-end">
            <Button type="button" onClick={submit} disabled={partyId === null || needsSide || !fields.amount || add.isPending}>
              {t('تسجيل الرصيد')}
            </Button>
          </div>
        </div>
      ) : null}
      <ItemsTable
        empty={t('لا توجد أرصدة موردين أو ناقلين')}
        heads={[t('الرقم'), t('الجهة'), t('النقل أو الساحة'), t('رقم فاتورة المورد'), t('التاريخ'), t('الاستحقاق'), t('المبلغ'), t('تم الدفع'), t('الحالة')]}
        canManage={canManage}
        rows={data.party_invoices.filter(inSide(sideFilter)).map((invoice) => ({
          id: invoice.id,
          cells: [
            <span key="n" dir="ltr" className="whitespace-nowrap font-mono">{invoice.number}</span>,
            `${invoice.party_type === 'carrier' ? t('ناقل') : t('مورد')}: ${partyName(invoice.party)}`,
            sideName(invoice.yard),
            invoice.reference ?? '—',
            <span key="d" dir="ltr" className="whitespace-nowrap font-mono">{formatDate(invoice.invoice_date)}</span>,
            <span key="u" dir="ltr" className="whitespace-nowrap font-mono">{formatDate(invoice.due_date)}</span>,
            <Money key="a" value={invoice.amount} />,
            <Money key="p" value={invoice.paid_amount} />,
            <StatusCell key="s" cancelled={invoice.status === 'cancelled'} />,
          ],
          cancel:
            invoice.status === 'active' && Number(invoice.paid_amount) === 0
              ? () => onCancel({ kind: 'party-invoices', id: invoice.id, number: invoice.number })
              : null,
        }))}
      />
    </Section>
  )
}

function DepositsSection({ data, canManage, onCancel, sideFilter }: SideSectionProps) {
  const [pickedSide, setPickedSide] = useState<OpeningSide | null>(null)
  const side = useOpeningSideChoice(pickedSide, canManage)
  const [clientId, setClientId] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const add = useAddOpeningItem()
  const submit = () => {
    if (clientId === null || side === null) return
    add.mutate(
      { kind: 'deposits', client_id: clientId, ...sidePayload(side), amount, ...(description ? { description } : {}) },
      {
        onSuccess: () => {
          setAmount('')
          setDescription('')
        },
      },
    )
  }

  return (
    <Section
      title={t('أمانات العملاء')}
      hint={t('أموال العملاء التي كانت لدى الشركة كأمانة عند البداية. تُخصم من فواتيرهم أو تُرد إليهم مثل أي أمانة.')}
    >
      {canManage ? (
        <div className="grid gap-3 md:grid-cols-2" data-testid="opening-deposit-form">
          <div className="space-y-1">
            <Label>{t('العميل')}</Label>
            <ClientSelect value={clientId} onChange={setClientId} />
          </div>
          <OpeningSideField id="opening-deposit-side" value={pickedSide} onChange={setPickedSide} />
          <div className="space-y-1">
            <Label htmlFor="opening-deposit-amount">{t('المبلغ')}</Label>
            <NumberInput id="opening-deposit-amount" value={amount} onValueChange={setAmount} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="opening-deposit-description">{t('البيان (اختياري)')}</Label>
            <FieldInput id="opening-deposit-description" value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div className="flex items-end">
            <Button type="button" onClick={submit} disabled={clientId === null || side === null || !amount || add.isPending}>
              {t('تسجيل الأمانة')}
            </Button>
          </div>
        </div>
      ) : null}
      <ItemsTable
        empty={t('لا توجد أمانات افتتاحية')}
        heads={[t('الرقم'), t('العميل'), t('النقل أو الساحة'), t('المبلغ'), t('البيان'), t('الحالة')]}
        canManage={canManage}
        rows={data.deposits.filter(inSide(sideFilter)).map((deposit) => ({
          id: deposit.id,
          cells: [
            <span key="n" dir="ltr" className="whitespace-nowrap font-mono">{deposit.number}</span>,
            partyName(deposit.client),
            sideName(deposit.yard),
            <Money key="a" value={deposit.amount} />,
            deposit.description ?? '—',
            <StatusCell key="s" cancelled={deposit.status === 'cancelled'} />,
          ],
          cancel: deposit.status === 'active' ? () => onCancel({ kind: 'deposits', id: deposit.id, number: deposit.number }) : null,
        }))}
      />
    </Section>
  )
}

function optionLabel(option: OpeningPartyOption): string {
  return option.code ? `${option.code} — ${option.name_ar}` : option.name_ar
}

function DriversSection({ data, canManage, onCancel }: ListSectionProps) {
  const [driverId, setDriverId] = useState<number | null>(null)
  const [side, setSide] = useState<'credit' | 'debit'>('credit')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const { data: options } = useOpeningPartyOptions(canManage)
  const add = useAddOpeningItem()
  const balances = data.party_balances.filter((balance) => balance.party_type === 'driver')
  const submit = () => {
    if (driverId === null) return
    add.mutate(
      { kind: 'drivers', driver_id: driverId, side, amount, ...(description ? { description } : {}) },
      {
        onSuccess: () => {
          setAmount('')
          setDescription('')
        },
      },
    )
  }

  return (
    <Section
      title={t('أرصدة السائقين')}
      hint={t('بدلات مستحقة للسائق لم تُصرف بعد، أو مبالغ عليه للشركة عند البداية. تُسجل على حساب مستحقات السائقين باسم السائق، ويقرؤها المسير وتسوية السائق كرصيده.')}
    >
      {canManage ? (
        <div className="grid gap-3 md:grid-cols-2" data-testid="opening-driver-form">
          <div className="space-y-1">
            <Label htmlFor="opening-driver">{t('السائق')}</Label>
            <SelectField
              id="opening-driver"
              allowEmpty
              placeholder={t('— اختر —')}
              options={(options?.drivers ?? []).map((driver) => ({ value: driver.id, label: optionLabel(driver) }))}
              value={driverId}
              onChange={setDriverId}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="opening-driver-side">{t('الاتجاه')}</Label>
            <SelectField<'credit' | 'debit'>
              id="opening-driver-side"
              allowEmpty={false}
              options={[
                { value: 'credit', label: t('مستحق للسائق') },
                { value: 'debit', label: t('على السائق للشركة') },
              ]}
              value={side}
              onChange={(next) => next && setSide(next)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="opening-driver-amount">{t('المبلغ')}</Label>
            <NumberInput id="opening-driver-amount" value={amount} onValueChange={setAmount} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="opening-driver-description">{t('البيان (اختياري)')}</Label>
            <FieldInput id="opening-driver-description" value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div className="flex items-end">
            <Button type="button" onClick={submit} disabled={driverId === null || !amount || add.isPending}>
              {t('تسجيل رصيد السائق')}
            </Button>
          </div>
        </div>
      ) : null}
      <ItemsTable
        empty={t('لا توجد أرصدة سائقين')}
        heads={[t('الرقم'), t('السائق'), t('الاتجاه'), t('المبلغ'), t('البيان'), t('الحالة')]}
        canManage={canManage}
        rows={balances.map((balance) => ({
          id: balance.id,
          cells: [
            <span key="n" dir="ltr" className="whitespace-nowrap font-mono">{balance.number}</span>,
            balance.driver?.name_ar ?? '—',
            balance.side === 'credit' ? t('مستحق للسائق') : t('على السائق للشركة'),
            <Money key="a" value={balance.amount} />,
            balance.description ?? '—',
            <StatusCell key="s" cancelled={balance.status === 'cancelled'} />,
          ],
          cancel: balance.status === 'active' ? () => onCancel({ kind: 'party-balances', id: balance.id, number: balance.number }) : null,
        }))}
      />
    </Section>
  )
}

function thisMonth(): string {
  return today().slice(0, 7)
}

function AdvancesSection({ data, canManage, onCancel }: ListSectionProps) {
  const [employeeId, setEmployeeId] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [installments, setInstallments] = useState('1')
  const [startMonth, setStartMonth] = useState(thisMonth())
  const [description, setDescription] = useState('')
  const { data: options } = useOpeningPartyOptions(canManage)
  const add = useAddOpeningItem()
  const advances = data.party_balances.filter((balance) => balance.party_type === 'employee')
  const submit = () => {
    if (employeeId === null) return
    add.mutate(
      {
        kind: 'advances',
        employee_id: employeeId,
        amount,
        installments_count: Number(installments),
        start_month: startMonth,
        ...(description ? { description } : {}),
      },
      {
        onSuccess: () => {
          setAmount('')
          setDescription('')
        },
      },
    )
  }

  return (
    <Section
      title={t('سلف الموظفين')}
      hint={t('المتبقي على الموظف من سلف قديمة عند البداية. تُسجل كسلفة مصروفة في شؤون الموظفين بأقساطها، ويخصمها المسير شهرياً مثل أي سلفة.')}
    >
      {canManage ? (
        <div className="grid gap-3 md:grid-cols-2" data-testid="opening-advance-form">
          <div className="space-y-1">
            <Label htmlFor="opening-advance-employee">{t('الموظف')}</Label>
            <SelectField
              id="opening-advance-employee"
              allowEmpty
              placeholder={t('— اختر —')}
              options={(options?.employees ?? []).map((employee) => ({ value: employee.id, label: optionLabel(employee) }))}
              value={employeeId}
              onChange={setEmployeeId}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="opening-advance-amount">{t('المتبقي من السلفة')}</Label>
            <NumberInput id="opening-advance-amount" value={amount} onValueChange={setAmount} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="opening-advance-installments">{t('عدد الأقساط')}</Label>
            <NumberInput id="opening-advance-installments" value={installments} onValueChange={setInstallments} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="opening-advance-start">{t('أول شهر خصم')}</Label>
            <FieldInput id="opening-advance-start" type="month" dir="ltr" value={startMonth} onChange={(event) => setStartMonth(event.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="opening-advance-description">{t('البيان (اختياري)')}</Label>
            <FieldInput id="opening-advance-description" value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div className="flex items-end">
            <Button type="button" onClick={submit} disabled={employeeId === null || !amount || !(Number(installments) >= 1) || !startMonth || add.isPending}>
              {t('تسجيل السلفة')}
            </Button>
          </div>
        </div>
      ) : null}
      <ItemsTable
        empty={t('لا توجد سلف افتتاحية')}
        heads={[t('الرقم'), t('الموظف'), t('رقم السلفة'), t('المبلغ'), t('الأقساط'), t('أول شهر خصم'), t('البيان'), t('الحالة')]}
        canManage={canManage}
        rows={advances.map((balance) => ({
          id: balance.id,
          cells: [
            <span key="n" dir="ltr" className="whitespace-nowrap font-mono">{balance.number}</span>,
            balance.employee?.name_ar ?? '—',
            <span key="v" dir="ltr" className="whitespace-nowrap font-mono">{balance.advance?.number ?? '—'}</span>,
            <Money key="a" value={balance.amount} />,
            balance.advance?.installments_count ?? '—',
            <span key="m" dir="ltr" className="whitespace-nowrap font-mono">{formatDate(balance.advance?.start_month)}</span>,
            balance.description ?? '—',
            <StatusCell key="s" cancelled={balance.status === 'cancelled'} />,
          ],
          cancel: balance.status === 'active' ? () => onCancel({ kind: 'party-balances', id: balance.id, number: balance.number }) : null,
        }))}
      />
    </Section>
  )
}

function ItemsTable({ heads, rows, canManage, empty }: {
  heads: string[]
  rows: { id: number; cells: ReactNode[]; cancel: (() => void) | null }[]
  canManage: boolean
  empty: string
}) {
  if (rows.length === 0) return <p className="text-sm text-slate-400">{empty}</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            {heads.map((head) => (
              <th key={head} className="p-2 text-start font-medium">{head}</th>
            ))}
            {canManage ? <th className="w-10 p-2" /> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-slate-100">
              {row.cells.map((cell, index) => (
                <td key={index} className="p-2">{cell}</td>
              ))}
              {canManage ? <td className="p-2">{row.cancel ? <CancelButton onClick={row.cancel} label={t('إلغاء')} /> : null}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CancelDialog({ item, onClose }: { item: { kind: OpeningCancelKind; id: number; number: string }; onClose: () => void }) {
  const cancel = useCancelOpeningItem()
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء الرصيد الافتتاحي')}</DialogTitle>
          <DialogDescription>
            {t('سيُلغى الرصيد')} <span dir="ltr" className="whitespace-nowrap font-mono">{item.number}</span> {t('وقيده. يُسمح بالإلغاء فقط إذا لم يُحصَّل أو يُدفع أو يُخصم منه شيء.')}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            type="button"
            variant="destructive"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate({ kind: item.kind, id: item.id }, { onSuccess: onClose })}
          >
            {t('تأكيد الإلغاء')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
