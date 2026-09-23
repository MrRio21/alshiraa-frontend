import type { ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { TablePagination } from '@/components/shared/TablePagination'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useAuthStore } from '@/store/authStore'
import {
  FINANCE_PERMISSIONS,
  LEDGER_ENTRY_TYPE_LABELS,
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
  useShipmentsReport,
  useTrialBalance,
  useUninvoicedFeesReport,
  useVehiclesReport,
} from '../../hooks/useFinancialReports'
import { formatFinancePartyName, formatInvoiceMoney } from '../../utils/clientInvoiceDisplay'
import { FinanceQueryError } from '../FinanceQueryError'
import { ReportExportButtons } from './ReportExportButtons'
import { moneyCell, ReportTable } from './ReportTable'
import type { FinanceAccount } from '../../types/financeAccount.type'
import type { TransportExpenseKind } from '../../types/financialReport.type'
import { t } from '@/i18n/t'

type ReportKind =
  | 'trial-balance'
  | 'profit-loss'
  | 'balance-sheet'
  | 'account-statement'
  | 'client-statement'
  | 'clients'
  | 'shipments'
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
  'shipments',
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
    label: 'كشف حساب بسيط',
    permission: FINANCE_PERMISSIONS.reportClientStatement,
  },
  { value: 'clients', label: 'تقرير العملاء', permission: FINANCE_PERMISSIONS.reportClients },
  { value: 'shipments', label: 'تقرير الشحنات', permission: FINANCE_PERMISSIONS.reportShipments },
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
        <ReportExportButtons
          report={kind}
          account_id={accountId ?? undefined}
          client_id={clientId ?? undefined}
          from_date={PERIOD_REPORTS.includes(kind) ? fromDate || undefined : undefined}
          to_date={PERIOD_REPORTS.includes(kind) ? toDate || undefined : undefined}
          as_of_date={
            kind === 'trial-balance' || kind === 'balance-sheet' ? asOf || undefined : undefined
          }
          source={
            kind === 'general-expenses'
              ? 'general'
              : kind === 'transport-expenses'
                ? 'transport'
                : kind === 'expenses'
                  ? 'all'
                  : undefined
          }
          transport_kind={
            kind === 'transport-expenses'
              ? transportKind === 'all'
                ? null
                : transportKind
              : undefined
          }
        />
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
              <ClientsReportPanel
                fromDate={fromDate || undefined}
                toDate={toDate || undefined}
                onOpenClientStatement={(id) => {
                  setClientId(id)
                  setKind('client-statement')
                }}
              />
            ) : null}
          </Can>
          <Can permission={FINANCE_PERMISSIONS.reportShipments}>
            {kind === 'shipments' ? (
              <ShipmentsReportPanel fromDate={fromDate || undefined} toDate={toDate || undefined} />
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

const TRIAL_BALANCE_TYPE_LABELS: Record<string, string> = {
  asset: 'أصول',
  liability: 'خصوم',
  equity: 'حقوق ملكية',
  revenue: 'إيرادات',
  expense: 'مصروفات',
}

function TrialBalancePanel({ asOfDate }: { asOfDate?: string }) {
  const query = useTrialBalance(asOfDate)
  const rows = useMemo(() => {
    const accounts = [...(query.data?.accounts ?? [])].sort((a, b) =>
      String(a.account?.code ?? '').localeCompare(String(b.account?.code ?? ''), 'ar', {
        numeric: true,
      })
    )
    return accounts.map((row) => {
      const debit = Number(row.debit_balance)
      const credit = Number(row.credit_balance)
      const typeKey = row.account?.type ?? ''
      const typeLabel = TRIAL_BALANCE_TYPE_LABELS[typeKey]
      return {
        code: row.account?.code ?? '—',
        name: row.account?.name_ar || row.account?.name_en || '—',
        type: typeLabel ? t(typeLabel) : typeKey || '—',
        debit: debit > 0 ? moneyCell(row.debit_balance) : '',
        credit: credit > 0 ? moneyCell(row.credit_balance) : '',
      }
    })
  }, [query.data?.accounts])

  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <ReportTable
        title={t('ميزان المراجعة')}
        subtitle={asOfDate ? `${t('حتى تاريخ')} ${asOfDate}` : undefined}
        columns={[
          { key: 'code', header: t('رمز الحساب'), widthClassName: 'w-28' },
          { key: 'name', header: t('اسم الحساب') },
          { key: 'type', header: t('النوع'), widthClassName: 'w-28' },
          {
            key: 'debit',
            header: t('مدين'),
            align: 'end',
            money: true,
            moneyTone: 'debit',
            widthClassName: 'w-36',
          },
          {
            key: 'credit',
            header: t('دائن'),
            align: 'end',
            money: true,
            moneyTone: 'credit',
            widthClassName: 'w-36',
          },
        ]}
        rows={rows}
        emptyMessage={t('لا توجد أرصدة')}
        footer={
          <LedgerTotals>
            <span>
              {t('مجموع المدين:')}{' '}
              <span dir="ltr">{formatInvoiceMoney(query.data?.total_debit_balance)}</span>
            </span>
            <span>
              {t('مجموع الدائن:')}{' '}
              <span dir="ltr">{formatInvoiceMoney(query.data?.total_credit_balance)}</span>
            </span>
            <span className={query.data?.is_balanced ? 'text-emerald-800' : 'text-amber-800'}>
              {query.data?.is_balanced ? t('الميزان متعادل') : t('الميزان غير متعادل')}
            </span>
          </LedgerTotals>
        }
      />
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

  const periodLabel =
    fromDate || toDate
      ? `${t('من')} ${fromDate || '—'} ${t('إلى')} ${toDate || '—'}`
      : undefined

  const sideColumns = [
    { key: 'code', header: t('الرمز'), widthClassName: 'w-28' },
    { key: 'name', header: t('الحساب') },
    {
      key: 'amount',
      header: t('المبلغ'),
      align: 'end' as const,
      money: true,
      moneyTone: 'balance' as const,
      widthClassName: 'w-40',
    },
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
            title={t('قائمة الدخل — الإيرادات')}
            subtitle={periodLabel}
            columns={sideColumns}
            rows={revenueRows}
            emptyMessage={t('لا توجد إيرادات في الفترة')}
            maxHeightClassName="max-h-[min(48vh,28rem)]"
            footer={
              <LedgerTotals>
                <span>{t('إجمالي الإيرادات')}</span>
                <span dir="ltr">{formatInvoiceMoney(query.data?.revenue?.total)}</span>
              </LedgerTotals>
            }
          />
          <ReportTable
            title={t('قائمة الدخل — المصروفات')}
            subtitle={periodLabel}
            columns={sideColumns}
            rows={expenseRows}
            emptyMessage={t('لا توجد مصروفات في الفترة')}
            maxHeightClassName="max-h-[min(48vh,28rem)]"
            footer={
              <LedgerTotals>
                <span>{t('إجمالي المصروفات')}</span>
                <span dir="ltr">{formatInvoiceMoney(query.data?.expenses?.total)}</span>
              </LedgerTotals>
            }
          />
        </div>
        <div className="border-2 border-slate-900 bg-amber-50 px-4 py-3">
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
    { key: 'code', header: t('رمز الحساب'), widthClassName: 'w-28' },
    { key: 'name', header: t('اسم الحساب') },
    {
      key: 'balance',
      header: t('الرصيد'),
      align: 'end' as const,
      money: true,
      moneyTone: 'balance' as const,
      widthClassName: 'w-40',
    },
  ]
  const asOfLabel = asOfDate ? `${t('حتى تاريخ')} ${asOfDate}` : undefined

  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <div className="space-y-4">
        <ReportTable
          title={t('الميزانية العمومية — الأصول')}
          subtitle={asOfLabel}
          columns={moneyCols}
          rows={sectionRows(query.data?.assets?.accounts)}
          emptyMessage={t('لا توجد أصول')}
          footer={
            <LedgerTotals>
              <span>{t('إجمالي الأصول')}</span>
              <span dir="ltr">{formatInvoiceMoney(query.data?.total_assets)}</span>
            </LedgerTotals>
          }
        />
        <ReportTable
          title={t('الميزانية العمومية — الخصوم')}
          subtitle={asOfLabel}
          columns={moneyCols}
          rows={sectionRows(query.data?.liabilities?.accounts)}
          emptyMessage={t('لا توجد خصوم')}
          footer={
            <LedgerTotals>
              <span>{t('إجمالي الخصوم')}</span>
              <span dir="ltr">{formatInvoiceMoney(query.data?.liabilities?.total)}</span>
            </LedgerTotals>
          }
        />
        <ReportTable
          title={t('الميزانية العمومية — حقوق الملكية')}
          subtitle={asOfLabel}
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
            title={t('كشف حساب')}
            subtitle={
              query.data?.account
                ? `${query.data.account.code ?? ''} — ${formatFinancePartyName(query.data.account)}`
                : undefined
            }
            columns={[
              { key: 'date', header: t('التاريخ'), widthClassName: 'w-28' },
              { key: 'number', header: t('رقم القيد'), widthClassName: 'w-32' },
              { key: 'description', header: t('البيان') },
              {
                key: 'debit',
                header: t('مدين'),
                align: 'end',
                money: true,
                moneyTone: 'debit',
                widthClassName: 'w-32',
              },
              {
                key: 'credit',
                header: t('دائن'),
                align: 'end',
                money: true,
                moneyTone: 'credit',
                widthClassName: 'w-32',
              },
              {
                key: 'balance',
                header: t('الرصيد'),
                align: 'end',
                money: true,
                moneyTone: 'balance',
                widthClassName: 'w-32',
              },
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
  const rows = (query.data?.entries ?? []).map((entry) => {
    const typeKey = entry.entry_type ?? ''
    const typeLabel = LEDGER_ENTRY_TYPE_LABELS[typeKey]
    return {
      date: entry.date ?? '—',
      type: typeLabel ? t(typeLabel) : typeKey || '—',
      description: entry.description ?? '—',
      debit: moneyCell(entry.debit),
      credit: moneyCell(entry.credit),
      balance: moneyCell(entry.balance),
    }
  })

  return (
    <div className="space-y-3">
      <div className="max-w-sm">
        <label className="mb-1 block text-xs text-slate-500">{t('العميل')}</label>
        <ClientSelect value={clientId} onChange={onClientChange} emptyLabel={t('اختر العميل')} />
      </div>
      {!clientId ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-slate-500">
          {t('اختر عميلاً لعرض كشف الحساب البسيط')}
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
          <LedgerTotals>
            <span>
              {t('رصيد أول المدة:')}{' '}
              <span dir="ltr">{formatInvoiceMoney(query.data?.opening_balance)}</span>
            </span>
            <span>
              {t('إجمالي عليه:')}{' '}
              <span dir="ltr">{formatInvoiceMoney(query.data?.total_debit)}</span>
            </span>
            <span>
              {t('إجمالي له:')}{' '}
              <span dir="ltr">{formatInvoiceMoney(query.data?.total_credit)}</span>
            </span>
            <span>
              {t('رصيد آخر المدة:')}{' '}
              <span dir="ltr">{formatInvoiceMoney(query.data?.closing_balance)}</span>
            </span>
          </LedgerTotals>
          <ReportTable
            title={t('كشف حساب بسيط')}
            subtitle={
              query.data?.client ? formatFinancePartyName(query.data.client) : undefined
            }
            columns={[
              { key: 'date', header: t('التاريخ'), widthClassName: 'w-28' },
              { key: 'type', header: t('النوع'), widthClassName: 'w-36' },
              { key: 'description', header: t('البيان') },
              {
                key: 'debit',
                header: t('عليه'),
                align: 'end',
                money: true,
                moneyTone: 'debit',
                widthClassName: 'w-32',
              },
              {
                key: 'credit',
                header: t('له'),
                align: 'end',
                money: true,
                moneyTone: 'credit',
                widthClassName: 'w-32',
              },
              {
                key: 'balance',
                header: t('الرصيد'),
                align: 'end',
                money: true,
                moneyTone: 'balance',
                widthClassName: 'w-32',
              },
            ]}
            rows={rows}
            emptyMessage={t('لا توجد حركات في هذه الفترة')}
            footer={
              <LedgerTotals>
                <span>
                  {t('إجمالي عليه:')}{' '}
                  <span dir="ltr">{formatInvoiceMoney(query.data?.total_debit)}</span>
                </span>
                <span>
                  {t('إجمالي له:')}{' '}
                  <span dir="ltr">{formatInvoiceMoney(query.data?.total_credit)}</span>
                </span>
                <span>
                  {t('الرصيد:')}{' '}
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

function ClientsReportPanel({
  fromDate,
  toDate,
  onOpenClientStatement,
}: {
  fromDate?: string
  toDate?: string
  onOpenClientStatement: (clientId: number) => void
}) {
  const [page, setPage] = useState(1)
  const perPage = 20

  useEffect(() => {
    setPage(1)
  }, [fromDate, toDate])

  const query = useClientsReport({
    from_date: fromDate,
    to_date: toDate,
    page,
    per_page: perPage,
  })
  const canStatement = useAuthStore((state) =>
    state.hasPermission(FINANCE_PERMISSIONS.reportClientStatement)
  )
  const rows = (query.data?.clients ?? []).map((row) => ({
    name: formatFinancePartyName(row),
    shipments: (
      <span dir="ltr" className="font-mono tabular-nums">
        {row.shipments_count ?? 0}
      </span>
    ),
    issued: (
      <span dir="ltr" className="font-mono tabular-nums">
        {row.issued_invoices_count ?? 0}
      </span>
    ),
    notIssued: (
      <span dir="ltr" className="font-mono tabular-nums">
        {row.not_issued_count ?? 0}
      </span>
    ),
    collected: (
      <span dir="ltr" className="font-mono tabular-nums">
        {row.collected_invoices_count ?? 0}
      </span>
    ),
    open: (
      <span dir="ltr" className="font-mono tabular-nums">
        {row.open_invoices_count ?? 0}
      </span>
    ),
    action: canStatement ? (
      <button
        type="button"
        className="btn-secondary btn-sm"
        onClick={() => onOpenClientStatement(row.id)}
      >
        {t('كشف حساب عميل')}
      </button>
    ) : (
      '—'
    ),
  }))

  const pageCount = Math.max(1, query.data?.meta?.last_page ?? 1)

  return (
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
          { key: 'shipments', header: t('عدد الشحنات'), align: 'end' },
          { key: 'issued', header: t('فواتير صادرة'), align: 'end' },
          { key: 'notIssued', header: t('بدون فاتورة'), align: 'end' },
          { key: 'collected', header: t('فواتير محصّلة'), align: 'end' },
          { key: 'open', header: t('فواتير مفتوحة'), align: 'end' },
          { key: 'action', header: t('كشف حساب') },
        ]}
        rows={rows}
        emptyMessage={t('لا يوجد عملاء في هذه الفترة')}
        footer={
          <LedgerTotals>
            <span>
              {t('الشحنات:')} <span dir="ltr">{query.data?.totals?.shipments_count ?? 0}</span>
            </span>
            <span>
              {t('صادرة:')} <span dir="ltr">{query.data?.totals?.issued_invoices_count ?? 0}</span>
            </span>
            <span>
              {t('بدون فاتورة:')} <span dir="ltr">{query.data?.totals?.not_issued_count ?? 0}</span>
            </span>
            <span>
              {t('محصّلة:')}{' '}
              <span dir="ltr">{query.data?.totals?.collected_invoices_count ?? 0}</span>
            </span>
            <span>
              {t('مفتوحة:')} <span dir="ltr">{query.data?.totals?.open_invoices_count ?? 0}</span>
            </span>
          </LedgerTotals>
        }
      />
      {pageCount > 1 ? (
        <TablePagination currentPage={page} pageCount={pageCount} onPageChange={setPage} />
      ) : null}
    </LoadingOrError>
  )
}

function ShipmentsReportPanel({ fromDate, toDate }: { fromDate?: string; toDate?: string }) {
  const [page, setPage] = useState(1)
  const perPage = 20

  useEffect(() => {
    setPage(1)
  }, [fromDate, toDate])

  const query = useShipmentsReport({
    from_date: fromDate,
    to_date: toDate,
    page,
    per_page: perPage,
  })
  const rows = (query.data?.shipments ?? []).map((row) => ({
    txn: row.transaction_number ?? '—',
    client: formatFinancePartyName(row.client),
    invoices: (
      <span dir="ltr" className="font-mono tabular-nums">
        {row.invoice_count ?? 0}
      </span>
    ),
    total: moneyCell(row.total),
    collected: moneyCell(row.collected),
    remaining: moneyCell(row.remaining),
  }))
  const pageCount = Math.max(1, query.data?.meta?.last_page ?? 1)

  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <LedgerTotals>
        <span>
          {t('إجمالي الشحنات:')}{' '}
          <span dir="ltr">{formatInvoiceMoney(query.data?.totals?.total_all)}</span>
        </span>
        <span>
          {t('إجمالي المحصّل:')}{' '}
          <span dir="ltr">{formatInvoiceMoney(query.data?.totals?.total_collected)}</span>
        </span>
        <span>
          {t('إجمالي المتبقي:')}{' '}
          <span dir="ltr">{formatInvoiceMoney(query.data?.totals?.total_remaining)}</span>
        </span>
      </LedgerTotals>
      <ReportTable
        title={t('تقرير الشحنات')}
        columns={[
          { key: 'txn', header: t('رقم الشحنة') },
          { key: 'client', header: t('العميل') },
          { key: 'invoices', header: t('عدد الفواتير'), align: 'end' },
          { key: 'total', header: t('الإجمالي'), align: 'end', money: true },
          { key: 'collected', header: t('المحصّل'), align: 'end', money: true },
          { key: 'remaining', header: t('المتبقي'), align: 'end', money: true },
        ]}
        rows={rows}
        emptyMessage={t('لا توجد شحنات بفواتير صادرة في هذه الفترة')}
      />
      {pageCount > 1 ? (
        <TablePagination currentPage={page} pageCount={pageCount} onPageChange={setPage} />
      ) : null}
    </LoadingOrError>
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
