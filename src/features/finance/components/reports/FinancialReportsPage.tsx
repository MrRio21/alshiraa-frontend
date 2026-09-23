import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { BookOpen, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useAuthStore } from '@/store/authStore'
import {
  FINANCE_PERMISSIONS,
  flattenFinanceAccounts,
  todayIsoDate,
  yearStartIsoDate,
} from '../../constants/finance.constants'
import { useAccountsChart } from '../../hooks/useAccountsChart'
import {
  useAccountStatement,
  useBalanceSheet,
  useClientStatement,
  useClientsReport,
  useOperationalExpensesReport,
  usePaidReturnedFeesReport,
  useProfitAndLoss,
  useTrialBalance,
  useUninvoicedFeesReport,
  useVehiclesReport,
} from '../../hooks/useFinancialReports'
import { formatFinancePartyName, formatInvoiceMoney } from '../../utils/clientInvoiceDisplay'
import { FinanceQueryError } from '../FinanceQueryError'
import { ClientsReportDetailSheet } from './ClientsReportDetailSheet'
import { moneyCell, ReportTable } from './ReportTable'
import type { FinanceAccount } from '../../types/financeAccount.type'
import type {
  ClientsReportRow,
  TransportExpenseKind,
  TrialBalanceRow,
} from '../../types/financialReport.type'
import { t } from '@/i18n/t'

type ReportKind =
  | 'trial-balance'
  | 'profit-loss'
  | 'balance-sheet'
  | 'account-statement'
  | 'client-statement'
  | 'clients'
  | 'uninvoiced-fees'
  | 'paid-returned-fees'
  | 'vehicles'
  | 'expenses'
  | 'general-expenses'
  | 'transport-expenses'

const PERIOD_REPORTS: ReportKind[] = [
  'profit-loss',
  'account-statement',
  'client-statement',
  'clients',
  'uninvoiced-fees',
  'paid-returned-fees',
  'vehicles',
  'expenses',
  'general-expenses',
  'transport-expenses',
]

const REPORT_OPTIONS: Array<{
  value: ReportKind
  label: string
  permission: string
}> = [
  { value: 'trial-balance', label: 'ميزان المراجعة', permission: FINANCE_PERMISSIONS.reportTrialBalance },
  { value: 'profit-loss', label: 'قائمة الدخل', permission: FINANCE_PERMISSIONS.reportProfitLoss },
  { value: 'balance-sheet', label: 'الميزانية', permission: FINANCE_PERMISSIONS.reportBalanceSheet },
  {
    value: 'account-statement',
    label: 'كشف حساب',
    permission: FINANCE_PERMISSIONS.reportAccountStatement,
  },
  {
    value: 'client-statement',
    label: 'كشف عميل',
    permission: FINANCE_PERMISSIONS.reportClientStatement,
  },
  { value: 'clients', label: 'تقرير العملاء', permission: FINANCE_PERMISSIONS.reportClients },
  {
    value: 'uninvoiced-fees',
    label: 'رسوم بدون فاتورة',
    permission: FINANCE_PERMISSIONS.reportUninvoicedFees,
  },
  {
    value: 'paid-returned-fees',
    label: 'رسوم مستردة مسددة بدون فاتورة',
    permission: FINANCE_PERMISSIONS.reportPaidReturnedFees,
  },
  {
    value: 'vehicles',
    label: 'تقرير المركبات',
    permission: FINANCE_PERMISSIONS.reportVehicles,
  },
  { value: 'expenses', label: 'كل المصروفات', permission: FINANCE_PERMISSIONS.reportExpenses },
  { value: 'general-expenses', label: 'المصروفات العامة', permission: FINANCE_PERMISSIONS.reportExpenses },
  {
    value: 'transport-expenses',
    label: 'مصروفات النقل',
    permission: FINANCE_PERMISSIONS.reportExpenses,
  },
]

const TRANSPORT_KIND_LABELS: Record<TransportExpenseKind, string> = {
  trip: 'رحلات',
  vehicle: 'حسب المركبة',
  general: 'عامة',
}

const EXPENSE_SOURCE_LABELS: Record<string, string> = {
  general: 'مصروف عام',
  transport: 'نقل',
  extra_service: 'خدمة إضافية',
}

export function FinancialReportsPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const available = REPORT_OPTIONS.filter((option) => hasPermission(option.permission))
  const [kind, setKind] = useState<ReportKind>(available[0]?.value ?? 'trial-balance')
  const [asOf, setAsOf] = useState(todayIsoDate)
  const [fromDate, setFromDate] = useState(() => yearStartIsoDate())
  const [toDate, setToDate] = useState(() => todayIsoDate())
  const [accountId, setAccountId] = useState<number | null>(null)
  const [clientId, setClientId] = useState<number | null>(null)
  const [transportKind, setTransportKind] = useState<TransportExpenseKind | 'all'>('all')

  if (available.length === 0) {
    return (
      <div className="flex h-96 items-center justify-center text-amber-800">
        
        {t('ليس لديك صلاحية لعرض التقارير المالية')}
      </div>
    )
  }

  const currentLabel = available.find((o) => o.value === kind)?.label ?? t('تقرير')

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <BookOpen className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('التقارير المالية')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            
            {t('عرض دفتري — حركة الحسابات والإجماليات كما يقرأها المحاسب')}
          </p>
        </div>
      </div>

      <div className="card flex flex-wrap items-end gap-3 px-4 py-3">
        <div>
          <label className="mb-1 block text-xs text-slate-500">{t('دفتر التقرير')}</label>
          <select
            className="input"
            value={kind}
            onChange={(e) => setKind(e.target.value as ReportKind)}
          >
            {available.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </div>
        {(kind === 'trial-balance' || kind === 'balance-sheet') && (
          <div>
            <label className="mb-1 block text-xs text-slate-500">{t('حتى تاريخ')}</label>
            <input
              type="date"
              className="input"
              value={asOf}
              onChange={(e) => setAsOf(e.target.value)}
            />
          </div>
        )}
        {PERIOD_REPORTS.includes(kind) && (
          <>
            <div>
              <label className="mb-1 block text-xs text-slate-500">{t('من')}</label>
              <input
                type="date"
                className="input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-500">{t('إلى')}</label>
              <input
                type="date"
                className="input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </>
        )}
        {kind === 'transport-expenses' && (
          <div>
            <label className="mb-1 block text-xs text-slate-500">{t('نوع مصروف النقل')}</label>
            <select
              className="input"
              value={transportKind}
              onChange={(e) => setTransportKind(e.target.value as TransportExpenseKind | 'all')}
            >
              <option value="all">{t('الكل')}</option>
              <option value="trip">{t('رحلات')}</option>
              <option value="vehicle">{t('حسب المركبة')}</option>
              <option value="general">{t('عامة')}</option>
            </select>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-300 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-800 bg-slate-50 px-4 py-3">
          <h2 className="text-base font-bold text-slate-900">{currentLabel}</h2>
          <p className="text-xs text-slate-500" dir="ltr">
            {(kind === 'trial-balance' || kind === 'balance-sheet') && asOf
              ? `as of ${asOf}`
              : fromDate || toDate
                ? `${fromDate || '…'} → ${toDate || '…'}`
                : null}
          </p>
        </div>

        <div className="space-y-4 p-4">
          <Can permission={FINANCE_PERMISSIONS.reportTrialBalance}>
            {kind === 'trial-balance' ? <TrialBalancePanel asOfDate={asOf || undefined} /> : null}
          </Can>
          <Can permission={FINANCE_PERMISSIONS.reportProfitLoss}>
            {kind === 'profit-loss' ? (
              <ProfitLossPanel fromDate={fromDate || undefined} toDate={toDate || undefined} />
            ) : null}
          </Can>
          <Can permission={FINANCE_PERMISSIONS.reportBalanceSheet}>
            {kind === 'balance-sheet' ? <BalanceSheetPanel asOfDate={asOf || undefined} /> : null}
          </Can>
          <Can permission={FINANCE_PERMISSIONS.reportAccountStatement}>
            {kind === 'account-statement' ? (
              <AccountStatementPanel
                accountId={accountId}
                onAccountChange={setAccountId}
                fromDate={fromDate || undefined}
                toDate={toDate || undefined}
              />
            ) : null}
          </Can>
          <Can permission={FINANCE_PERMISSIONS.reportClientStatement}>
            {kind === 'client-statement' ? (
              <ClientStatementPanel
                clientId={clientId}
                onClientChange={setClientId}
                fromDate={fromDate || undefined}
                toDate={toDate || undefined}
              />
            ) : null}
          </Can>
          <Can permission={FINANCE_PERMISSIONS.reportClients}>
            {kind === 'clients' ? (
              <ClientsReportPanel fromDate={fromDate || undefined} toDate={toDate || undefined} />
            ) : null}
          </Can>
          <Can permission={FINANCE_PERMISSIONS.reportUninvoicedFees}>
            {kind === 'uninvoiced-fees' ? (
              <UninvoicedFeesPanel fromDate={fromDate || undefined} toDate={toDate || undefined} />
            ) : null}
          </Can>
          <Can permission={FINANCE_PERMISSIONS.reportPaidReturnedFees}>
            {kind === 'paid-returned-fees' ? (
              <PaidReturnedFeesPanel fromDate={fromDate || undefined} toDate={toDate || undefined} />
            ) : null}
          </Can>
          <Can permission={FINANCE_PERMISSIONS.reportVehicles}>
            {kind === 'vehicles' ? (
              <VehiclesReportPanel fromDate={fromDate || undefined} toDate={toDate || undefined} />
            ) : null}
          </Can>
          <Can permission={FINANCE_PERMISSIONS.reportExpenses}>
            {kind === 'expenses' ? (
              <OperationalExpensesPanel
                fromDate={fromDate || undefined}
                toDate={toDate || undefined}
                source="all"
                title={t('كل المصروفات')}
              />
            ) : null}
            {kind === 'general-expenses' ? (
              <OperationalExpensesPanel
                fromDate={fromDate || undefined}
                toDate={toDate || undefined}
                source="general"
                title={t('المصروفات العامة')}
              />
            ) : null}
            {kind === 'transport-expenses' ? (
              <OperationalExpensesPanel
                fromDate={fromDate || undefined}
                toDate={toDate || undefined}
                source="transport"
                transportKind={transportKind === 'all' ? null : transportKind}
                title={t('مصروفات النقل')}
              />
            ) : null}
          </Can>
        </div>
      </div>
    </div>
  )
}

function LoadingOrError({
  isLoading,
  isError,
  error,
  refetch,
  children,
}: {
  isLoading: boolean
  isError: boolean
  error: unknown
  refetch: () => void
  children: ReactNode
}) {
  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لهذا التقرير')}
        errorMessage={t('تعذر تحميل التقرير')}
        onRetry={refetch}
      />
    )
  }
  if (isLoading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }
  return <>{children}</>
}

function LedgerTotals({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm font-bold text-slate-900">
      {children}
    </div>
  )
}

/** ترتيب قياسي: حسابات الميزانية ثم قائمة الدخل */
const TRIAL_BALANCE_TYPE_ORDER: Record<string, number> = {
  asset: 1,
  liability: 2,
  equity: 3,
  revenue: 4,
  expense: 5,
}

const TRIAL_BALANCE_TYPE_LABELS: Record<string, string> = {
  asset: 'أصول',
  liability: 'خصوم',
  equity: 'حقوق ملكية',
  revenue: 'إيرادات',
  expense: 'مصروفات',
}

const TRIAL_BALANCE_DEBIT_TYPES = ['asset', 'expense'] as const
const TRIAL_BALANCE_CREDIT_TYPES = ['liability', 'equity', 'revenue'] as const

type TrialBalanceSection = {
  type: string
  label: string
  rows: Array<{ name: string; amount: string }>
}

function toTrialBalanceRows(accounts: TrialBalanceRow[], side: 'debit' | 'credit') {
  return accounts
    .sort((a, b) =>
      String(a.account?.code ?? '').localeCompare(String(b.account?.code ?? ''), 'ar', {
        numeric: true,
      })
    )
    .map((row) => ({
      name: row.account?.name_ar || row.account?.name_en || '—',
      amount: moneyCell(side === 'debit' ? row.debit_balance : row.credit_balance),
    }))
}

function groupTrialBalanceByNature(
  accounts: TrialBalanceRow[] | undefined,
  side: 'debit' | 'credit',
  preferredTypes: readonly string[]
): TrialBalanceSection[] {
  const filtered = (accounts ?? []).filter((row) => {
    const amount = Number(side === 'debit' ? row.debit_balance : row.credit_balance)
    return Number.isFinite(amount) && amount > 0
  })

  const preferred = preferredTypes
    .map((type) => {
      const typeAccounts = filtered.filter((row) => (row.account?.type ?? '') === type)
      return {
        type,
        label: t(TRIAL_BALANCE_TYPE_LABELS[type]) ?? type,
        rows: toTrialBalanceRows(typeAccounts, side),
      }
    })
    .filter((section) => section.rows.length > 0)

  const known = new Set(preferredTypes)
  const leftovers = filtered.filter((row) => !known.has(row.account?.type ?? ''))
  const leftoverTypes = [...new Set(leftovers.map((row) => row.account?.type || 'other'))].sort(
    (a, b) => (TRIAL_BALANCE_TYPE_ORDER[a] ?? 99) - (TRIAL_BALANCE_TYPE_ORDER[b] ?? 99)
  )

  const extra = leftoverTypes.map((type) => {
    const typeAccounts = leftovers.filter((row) => (row.account?.type || 'other') === type)
    return {
      type,
      label: t(TRIAL_BALANCE_TYPE_LABELS[type]) ?? type,
      rows: toTrialBalanceRows(typeAccounts, side),
    }
  })

  return [...preferred, ...extra]
}

function TrialBalanceSide({
  title,
  sections,
  emptyMessage,
}: {
  title: string
  sections: TrialBalanceSection[]
  emptyMessage: string
}) {
  const columns = [
    { key: 'name', header: t('اسم الحساب') },
    { key: 'amount', header: t('الرصيد'), align: 'end' as const, money: true },
  ]

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-slate-300 bg-navy-800 px-4 py-2 text-center text-sm font-bold text-white">
        {title}
      </div>
      {sections.length === 0 ? (
        <div className="rounded-lg border border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          {emptyMessage}
        </div>
      ) : (
        sections.map((section) => (
          <ReportTable
            key={section.type}
            title={t(section.label)}
            columns={columns}
            rows={section.rows}
            maxHeightClassName="max-h-[min(36vh,20rem)]"
          />
        ))
      )}
    </div>
  )
}

function TrialBalancePanel({ asOfDate }: { asOfDate?: string }) {
  const query = useTrialBalance(asOfDate)
  const debitSections = useMemo(
    () => groupTrialBalanceByNature(query.data?.accounts, 'debit', TRIAL_BALANCE_DEBIT_TYPES),
    [query.data?.accounts]
  )
  const creditSections = useMemo(
    () => groupTrialBalanceByNature(query.data?.accounts, 'credit', TRIAL_BALANCE_CREDIT_TYPES),
    [query.data?.accounts]
  )

  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <div className="space-y-3">
        <div className="grid gap-4 lg:grid-cols-2">
          <TrialBalanceSide
            title={t('الأرصدة المدينة')}
            sections={debitSections}
            emptyMessage={t('لا توجد أرصدة مدينة')}
          />
          <TrialBalanceSide
            title={t('الأرصدة الدائنة')}
            sections={creditSections}
            emptyMessage={t('لا توجد أرصدة دائنة')}
          />
        </div>
        <div className="border-t-[3px] border-double border-slate-900 bg-amber-50 px-4 py-3">
          <LedgerTotals>
            <span>
              
              {t('مجموع الأرصدة المدينة:')}{' '}
              <span dir="ltr">{formatInvoiceMoney(query.data?.total_debit_balance)}</span>
            </span>
            <span>
              
              {t('مجموع الأرصدة الدائنة:')}{' '}
              <span dir="ltr">{formatInvoiceMoney(query.data?.total_credit_balance)}</span>
            </span>
            <span className={query.data?.is_balanced ? 'text-emerald-800' : 'text-amber-800'}>
              {query.data?.is_balanced ? t('الميزان متعادل') : t('الميزان غير متعادل')}
            </span>
          </LedgerTotals>
        </div>
      </div>
    </LoadingOrError>
  )
}

function ProfitLossPanel({ fromDate, toDate }: { fromDate?: string; toDate?: string }) {
  const query = useProfitAndLoss({ from_date: fromDate, to_date: toDate })
  const revenueRows = (query.data?.revenue?.accounts ?? []).map((row) => ({
    code: row.account?.code ?? '—',
    name: row.account?.name_ar || row.account?.code || '—',
    amount: moneyCell(row.balance),
  }))
  const expenseRows = (query.data?.expenses?.accounts ?? []).map((row) => ({
    code: row.account?.code ?? '—',
    name: row.account?.name_ar || row.account?.code || '—',
    amount: moneyCell(row.balance),
  }))

  const sideColumns = [
    { key: 'code', header: t('الرمز') },
    { key: 'name', header: t('الحساب') },
    { key: 'amount', header: t('المبلغ'), align: 'end' as const, money: true },
  ]

  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <div className="space-y-3">
        <div className="grid gap-4 lg:grid-cols-2">
          <ReportTable
            title={t('الأرباح / الإيرادات')}
            columns={sideColumns}
            rows={revenueRows}
            emptyMessage={t('لا توجد إيرادات في الفترة')}
            maxHeightClassName="max-h-[min(48vh,28rem)]"
          />
          <ReportTable
            title={t('الخسائر / المصروفات')}
            columns={sideColumns}
            rows={expenseRows}
            emptyMessage={t('لا توجد مصروفات في الفترة')}
            maxHeightClassName="max-h-[min(48vh,28rem)]"
          />
        </div>
        <div className="border-t-[3px] border-double border-slate-900 bg-amber-50 px-4 py-3">
          <LedgerTotals>
            <span>{t('صافي نتيجة الفترة (أرباح − خسائر)')}</span>
            <span dir="ltr" className="text-base">
              {formatInvoiceMoney(query.data?.net_profit)}
            </span>
          </LedgerTotals>
        </div>
      </div>
    </LoadingOrError>
  )
}

function BalanceSheetPanel({ asOfDate }: { asOfDate?: string }) {
  const query = useBalanceSheet(asOfDate)
  const sectionRows = (
    accounts:
      | Array<{
          account?: { name_ar?: string | null; code?: string | null } | null
          balance?: string | number | null
        }>
      | undefined
  ) =>
    (accounts ?? []).map((row) => ({
      code: row.account?.code ?? '—',
      name: row.account?.name_ar || row.account?.code || '—',
      balance: moneyCell(row.balance),
    }))

  const moneyCols = [
    { key: 'code', header: t('رمز الحساب') },
    { key: 'name', header: t('اسم الحساب') },
    { key: 'balance', header: t('الرصيد'), align: 'end' as const, money: true },
  ]

  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <div className="space-y-4">
        <ReportTable
          title={t('الأصول')}
          columns={moneyCols}
          rows={sectionRows(query.data?.assets?.accounts)}
          emptyMessage={t('لا توجد أصول')}
        />
        <ReportTable
          title={t('الخصوم')}
          columns={moneyCols}
          rows={sectionRows(query.data?.liabilities?.accounts)}
          emptyMessage={t('لا توجد خصوم')}
        />
        <ReportTable
          title={t('حقوق الملكية')}
          columns={moneyCols}
          rows={sectionRows(query.data?.equity?.accounts)}
          emptyMessage={t('لا توجد حقوق ملكية')}
          footer={
            <LedgerTotals>
              <span>
                
                {t('إجمالي الأصول:')}{' '}
                <span dir="ltr">{formatInvoiceMoney(query.data?.total_assets)}</span>
              </span>
              <span>
                
                {t('الخصوم + حقوق الملكية:')}{' '}
                <span dir="ltr">
                  {formatInvoiceMoney(query.data?.total_liabilities_and_equity)}
                </span>
              </span>
              <span className={query.data?.is_balanced ? 'text-emerald-800' : 'text-amber-800'}>
                {query.data?.is_balanced ? t('الميزانية متعادلة') : t('الميزانية غير متعادلة')}
              </span>
            </LedgerTotals>
          }
        />
      </div>
    </LoadingOrError>
  )
}

function AccountStatementPanel({
  accountId,
  onAccountChange,
  fromDate,
  toDate,
}: {
  accountId: number | null
  onAccountChange: (id: number | null) => void
  fromDate?: string
  toDate?: string
}) {
  const chart = useAccountsChart()
  const postingAccounts = useMemo(
    () => flattenFinanceAccounts(chart.data ?? []).filter((account) => !account.is_header),
    [chart.data]
  )
  const query = useAccountStatement(accountId ?? undefined, {
    from_date: fromDate,
    to_date: toDate,
  })
  const rows = (query.data?.entries ?? []).map((entry) => ({
    date: entry.date ?? '—',
    number: entry.entry_number ?? '—',
    description: entry.description ?? '—',
    debit: moneyCell(entry.debit),
    credit: moneyCell(entry.credit),
    balance: moneyCell(entry.balance),
  }))

  return (
    <div className="space-y-3">
      <div className="max-w-md">
        <label className="mb-1 block text-xs text-slate-500">{t('الحساب')}</label>
        <select
          className="input w-full"
          value={accountId ?? ''}
          onChange={(e) => onAccountChange(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">{t('اختر الحساب')}</option>
          {postingAccounts.map((account: FinanceAccount) => (
            <option key={account.id} value={account.id}>
              {account.code} — {account.name_ar}
            </option>
          ))}
        </select>
      </div>
      {!accountId ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-slate-500">
          
          {t('اختر حسابًا لفتح دفتر الحركة')}
        </div>
      ) : (
        <LoadingOrError
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          refetch={() => query.refetch()}
        >
          <ReportTable
            title={t('دفتر حركة الحساب')}
            columns={[
              { key: 'date', header: t('التاريخ') },
              { key: 'number', header: t('رقم القيد') },
              { key: 'description', header: t('البيان') },
              { key: 'debit', header: t('مدين'), align: 'end', money: true },
              { key: 'credit', header: t('دائن'), align: 'end', money: true },
              { key: 'balance', header: t('الرصيد'), align: 'end', money: true },
            ]}
            rows={rows}
            footer={
              <LedgerTotals>
                <span>
                  
                  {t('رصيد أول المدة:')}{' '}
                  <span dir="ltr">{formatInvoiceMoney(query.data?.opening_balance)}</span>
                </span>
                <span>
                  
                  {t('رصيد آخر المدة:')}{' '}
                  <span dir="ltr">{formatInvoiceMoney(query.data?.closing_balance)}</span>
                </span>
              </LedgerTotals>
            }
          />
        </LoadingOrError>
      )}
    </div>
  )
}

function ClientStatementPanel({
  clientId,
  onClientChange,
  fromDate,
  toDate,
}: {
  clientId: number | null
  onClientChange: (id: number | null) => void
  fromDate?: string
  toDate?: string
}) {
  const query = useClientStatement(clientId ?? undefined, {
    from_date: fromDate,
    to_date: toDate,
  })
  const rows = (query.data?.entries ?? []).map((entry) => ({
    date: entry.date ?? '—',
    number: entry.entry_number ?? '—',
    description: entry.description ?? '—',
    debit: moneyCell(entry.debit),
    credit: moneyCell(entry.credit),
    balance: moneyCell(entry.balance),
  }))

  return (
    <div className="space-y-3">
      <div className="max-w-sm">
        <label className="mb-1 block text-xs text-slate-500">{t('العميل')}</label>
        <ClientSelect value={clientId} onChange={onClientChange} emptyLabel={t('اختر العميل')} />
      </div>
      {!clientId ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-slate-500">
          
          {t('اختر عميلًا لفتح دفتر كشف العميل')}
        </div>
      ) : (
        <LoadingOrError
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          refetch={() => query.refetch()}
        >
          <p className="text-sm font-semibold text-slate-800">
            
            {t('العميل:')} {formatFinancePartyName(query.data?.client)}
          </p>
          <ReportTable
            title={t('دفتر كشف العميل')}
            columns={[
              { key: 'date', header: t('التاريخ') },
              { key: 'number', header: t('رقم القيد') },
              { key: 'description', header: t('البيان') },
              { key: 'debit', header: t('مدين'), align: 'end', money: true },
              { key: 'credit', header: t('دائن'), align: 'end', money: true },
              { key: 'balance', header: t('الرصيد'), align: 'end', money: true },
            ]}
            rows={rows}
            footer={
              <LedgerTotals>
                <span>
                  
                  {t('رصيد أول المدة:')}{' '}
                  <span dir="ltr">{formatInvoiceMoney(query.data?.opening_balance)}</span>
                </span>
                <span>
                  
                  {t('رصيد آخر المدة:')}{' '}
                  <span dir="ltr">{formatInvoiceMoney(query.data?.closing_balance)}</span>
                </span>
              </LedgerTotals>
            }
          />
        </LoadingOrError>
      )}
    </div>
  )
}

function ClientsReportPanel({ fromDate, toDate }: { fromDate?: string; toDate?: string }) {
  const [selected, setSelected] = useState<ClientsReportRow | null>(null)
  const query = useClientsReport({ from_date: fromDate, to_date: toDate })
  const rows = (query.data?.clients ?? []).map((row) => ({
    name: formatFinancePartyName(row),
    remaining: moneyCell(row.remaining_balance),
    remainingCount: (
      <span dir="ltr" className="font-mono tabular-nums">
        {row.remaining_count ?? 0}
      </span>
    ),
    action: (
      <button
        type="button"
        className="btn-secondary btn-sm"
        onClick={() => setSelected(row)}
      >
        {t('التفاصيل')}
      </button>
    ),
  }))

  return (
    <>
      <LoadingOrError
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        refetch={() => query.refetch()}
      >
        <ReportTable
          title={t('تقرير العملاء')}
          columns={[
            { key: 'name', header: t('العميل') },
            { key: 'remaining', header: t('الرصيد المتبقي'), align: 'end', money: true },
            { key: 'remainingCount', header: t('عدد الفواتير المتبقية'), align: 'end' },
            { key: 'action', header: t('التفاصيل') },
          ]}
          rows={rows}
          emptyMessage={t('لا يوجد عملاء بفواتير في هذه الفترة')}
          footer={
            <LedgerTotals>
              <span>
                {t('الرصيد المتبقي:')}{' '}
                <span dir="ltr">{formatInvoiceMoney(query.data?.totals?.remaining_balance)}</span>
              </span>
              <span>
                {t('فواتير بمتبقي:')}{' '}
                <span dir="ltr">{query.data?.totals?.remaining_count ?? 0}</span>
              </span>
              <span>
                {t('الإجمالي الكلي:')}{' '}
                <span dir="ltr">{formatInvoiceMoney(query.data?.totals?.total_everything)}</span>
              </span>
            </LedgerTotals>
          }
        />
      </LoadingOrError>
      <ClientsReportDetailSheet
        client={selected}
        open={selected != null}
        fromDate={fromDate}
        toDate={toDate}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      />
    </>
  )
}

function UninvoicedFeesPanel({ fromDate, toDate }: { fromDate?: string; toDate?: string }) {
  const query = useUninvoicedFeesReport({ from_date: fromDate, to_date: toDate })
  const rows = (query.data?.rows ?? []).map((row) => ({
    date: row.date ?? '—',
    kind: row.kind === 'reimbursement' ? t('رسوم معاد تحميلها') : t('خدمة إضافية'),
    txn: row.transaction_number ?? '—',
    client: formatFinancePartyName(row.client),
    name: row.name ?? '—',
    amount: moneyCell(row.amount),
  }))

  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <ReportTable
        title={t('رسوم وخدمات لم تُصدر لها فاتورة')}
        columns={[
          { key: 'date', header: t('التاريخ') },
          { key: 'kind', header: t('النوع') },
          { key: 'txn', header: t('رقم المعاملة') },
          { key: 'client', header: t('العميل') },
          { key: 'name', header: t('البيان') },
          { key: 'amount', header: t('المبلغ'), align: 'end', money: true },
        ]}
        rows={rows}
        emptyMessage={t('لا توجد رسوم معلّقة')}
        footer={
          <LedgerTotals>
            <span>
              {t('الإجمالي:')} <span dir="ltr">{formatInvoiceMoney(query.data?.total)}</span>
            </span>
          </LedgerTotals>
        }
      />
    </LoadingOrError>
  )
}

function PaidReturnedFeesPanel({ fromDate, toDate }: { fromDate?: string; toDate?: string }) {
  const query = usePaidReturnedFeesReport({ from_date: fromDate, to_date: toDate })
  const rows = (query.data?.rows ?? []).map((row) => ({
    paidAt: row.paid_at ?? row.date ?? '—',
    txn: row.transaction_number ?? '—',
    client: formatFinancePartyName(row.client),
    name: row.name ?? '—',
    amount: moneyCell(row.amount),
  }))

  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <ReportTable
        title={t('رسوم مستردة مسددة بدون فاتورة عميل')}
        columns={[
          { key: 'paidAt', header: t('تاريخ السداد') },
          { key: 'txn', header: t('رقم المعاملة') },
          { key: 'client', header: t('العميل') },
          { key: 'name', header: t('البيان') },
          { key: 'amount', header: t('المبلغ'), align: 'end', money: true },
        ]}
        rows={rows}
        emptyMessage={t('لا توجد رسوم مستردة مسددة بدون فاتورة')}
        footer={
          <LedgerTotals>
            <span>
              {t('العدد:')} <span dir="ltr">{query.data?.count ?? rows.length}</span>
            </span>
            <span>
              {t('الإجمالي:')} <span dir="ltr">{formatInvoiceMoney(query.data?.total)}</span>
            </span>
          </LedgerTotals>
        }
      />
    </LoadingOrError>
  )
}

function VehiclesReportPanel({ fromDate, toDate }: { fromDate?: string; toDate?: string }) {
  const query = useVehiclesReport({ from_date: fromDate, to_date: toDate })
  const rows = (query.data?.vehicles ?? []).map((row) => ({
    code: row.vehicle_code ?? '—',
    plate: row.plate ?? '—',
    trips: (
      <span dir="ltr" className="font-mono tabular-nums">
        {row.trip_count ?? 0}
      </span>
    ),
    income: moneyCell(row.income),
    expenses: moneyCell(row.expenses),
    net: moneyCell(row.net),
  }))

  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <ReportTable
        title={t('دخل ومصروفات المركبات')}
        columns={[
          { key: 'code', header: t('رمز المركبة') },
          { key: 'plate', header: t('اللوحة') },
          { key: 'trips', header: t('الرحلات'), align: 'end' },
          { key: 'income', header: t('الدخل'), align: 'end', money: true },
          { key: 'expenses', header: t('المصروفات'), align: 'end', money: true },
          { key: 'net', header: t('الصافي'), align: 'end', money: true },
        ]}
        rows={rows}
        emptyMessage={t('لا توجد حركة مركبات في هذه الفترة')}
        footer={
          <LedgerTotals>
            <span>
              {t('الدخل:')}{' '}
              <span dir="ltr">{formatInvoiceMoney(query.data?.totals?.income)}</span>
            </span>
            <span>
              {t('المصروفات:')}{' '}
              <span dir="ltr">{formatInvoiceMoney(query.data?.totals?.expenses)}</span>
            </span>
            <span>
              {t('الصافي:')} <span dir="ltr">{formatInvoiceMoney(query.data?.totals?.net)}</span>
            </span>
          </LedgerTotals>
        }
      />
    </LoadingOrError>
  )
}

function OperationalExpensesPanel({
  fromDate,
  toDate,
  source,
  transportKind,
  title,
}: {
  fromDate?: string
  toDate?: string
  source: 'all' | 'general' | 'transport'
  transportKind?: TransportExpenseKind | null
  title: string
}) {
  const query = useOperationalExpensesReport({
    from_date: fromDate,
    to_date: toDate,
    source,
    transport_kind: transportKind,
  })
  const showTransportCols = source !== 'general'
  const rows = (query.data?.rows ?? []).map((row) => ({
    date: row.date ?? '—',
    source: t(EXPENSE_SOURCE_LABELS[row.source ?? ''] ?? row.source ?? '—'),
    kind:
      row.source === 'transport'
        ? t(
            TRANSPORT_KIND_LABELS[(row.kind as TransportExpenseKind) ?? 'general'] ??
              row.kind ??
              '—'
          )
        : t(EXPENSE_SOURCE_LABELS[row.kind ?? ''] ?? '—'),
    number: row.number ?? row.trip_number ?? '—',
    name: row.name ?? '—',
    vehicle: row.vehicle ?? '—',
    amount: moneyCell(row.amount),
  }))

  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <ReportTable
        title={title}
        columns={[
          { key: 'date', header: t('التاريخ') },
          { key: 'source', header: t('المصدر') },
          { key: 'kind', header: t('النوع') },
          { key: 'number', header: t('الرقم') },
          { key: 'name', header: t('البيان') },
          ...(showTransportCols ? [{ key: 'vehicle', header: t('المركبة') }] : []),
          { key: 'amount', header: t('المبلغ'), align: 'end' as const, money: true },
        ]}
        rows={rows}
        emptyMessage={t('لا توجد مصروفات في الفترة')}
        footer={
          <LedgerTotals>
            <span>
              {t('الإجمالي:')} <span dir="ltr">{formatInvoiceMoney(query.data?.total)}</span>
            </span>
          </LedgerTotals>
        }
      />
    </LoadingOrError>
  )
}
