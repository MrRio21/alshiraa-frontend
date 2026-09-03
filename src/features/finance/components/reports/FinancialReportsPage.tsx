import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { BarChart3, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useAuthStore } from '@/store/authStore'
import {
  FINANCE_PERMISSIONS,
  flattenFinanceAccounts,
  todayIsoDate,
} from '../../constants/finance.constants'
import { useAccountsChart } from '../../hooks/useAccountsChart'
import {
  useAccountStatement,
  useBalanceSheet,
  useClientStatement,
  useProfitAndLoss,
  useTrialBalance,
} from '../../hooks/useFinancialReports'
import { formatFinancePartyName, formatInvoiceMoney } from '../../utils/clientInvoiceDisplay'
import { FinanceQueryError } from '../FinanceQueryError'
import { moneyCell, ReportTable } from './ReportTable'
import type { FinanceAccount } from '../../types/financeAccount.type'

type ReportKind =
  | 'trial-balance'
  | 'profit-loss'
  | 'balance-sheet'
  | 'account-statement'
  | 'client-statement'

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
]

export function FinancialReportsPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const available = REPORT_OPTIONS.filter((option) => hasPermission(option.permission))
  const [kind, setKind] = useState<ReportKind>(available[0]?.value ?? 'trial-balance')
  const [asOf, setAsOf] = useState(todayIsoDate)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState(todayIsoDate)
  const [accountId, setAccountId] = useState<number | null>(null)
  const [clientId, setClientId] = useState<number | null>(null)

  if (available.length === 0) {
    return (
      <div className="flex h-96 items-center justify-center text-amber-800">
        ليس لديك صلاحية لعرض التقارير المالية
      </div>
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <BarChart3 className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">التقارير المالية</h1>
          <p className="mt-0.5 text-sm text-slate-500">من القيود المرحلة في النظام — بدون تعديل يدوي</p>
        </div>
      </div>

      <div className="card flex flex-wrap items-end gap-3 px-4 py-3">
        <div>
          <label className="mb-1 block text-xs text-slate-500">التقرير</label>
          <select
            className="input"
            value={kind}
            onChange={(e) => setKind(e.target.value as ReportKind)}
          >
            {available.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {(kind === 'trial-balance' || kind === 'balance-sheet') && (
          <div>
            <label className="mb-1 block text-xs text-slate-500">حتى تاريخ</label>
            <input type="date" className="input" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
          </div>
        )}
        {(kind === 'profit-loss' || kind === 'account-statement' || kind === 'client-statement') && (
          <>
            <div>
              <label className="mb-1 block text-xs text-slate-500">من</label>
              <input
                type="date"
                className="input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-500">إلى</label>
              <input type="date" className="input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </>
        )}
      </div>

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
        forbiddenMessage="ليس لديك صلاحية لهذا التقرير"
        errorMessage="تعذر تحميل التقرير"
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

function TrialBalancePanel({ asOfDate }: { asOfDate?: string }) {
  const query = useTrialBalance(asOfDate)
  const rows = (query.data?.accounts ?? []).map((row) => ({
    code: row.account?.code ?? '—',
    name: row.account?.name_ar || row.account?.name_en || '—',
    debit: moneyCell(row.debit_balance),
    credit: moneyCell(row.credit_balance),
  }))
  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <ReportTable
        columns={[
          { key: 'code', header: 'الرمز' },
          { key: 'name', header: 'الحساب' },
          { key: 'debit', header: 'مدين', align: 'end' },
          { key: 'credit', header: 'دائن', align: 'end' },
        ]}
        rows={rows}
      />
      <div className="flex flex-wrap gap-4 text-sm font-medium text-slate-700">
        <span>إجمالي المدين: {formatInvoiceMoney(query.data?.total_debit_balance)}</span>
        <span>إجمالي الدائن: {formatInvoiceMoney(query.data?.total_credit_balance)}</span>
        <span>{query.data?.is_balanced ? 'متوازن' : 'غير متوازن'}</span>
      </div>
    </LoadingOrError>
  )
}

function ProfitLossPanel({ fromDate, toDate }: { fromDate?: string; toDate?: string }) {
  const query = useProfitAndLoss({ from_date: fromDate, to_date: toDate })
  const revenueRows = (query.data?.revenue?.accounts ?? []).map((row) => ({
    name: row.account?.name_ar || row.account?.code || '—',
    balance: moneyCell(row.balance),
  }))
  const expenseRows = (query.data?.expenses?.accounts ?? []).map((row) => ({
    name: row.account?.name_ar || row.account?.code || '—',
    balance: moneyCell(row.balance),
  }))
  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <h2 className="font-semibold text-slate-800">الإيرادات</h2>
      <ReportTable
        columns={[
          { key: 'name', header: 'الحساب' },
          { key: 'balance', header: 'الرصيد', align: 'end' },
        ]}
        rows={revenueRows}
      />
      <h2 className="font-semibold text-slate-800">المصروفات</h2>
      <ReportTable
        columns={[
          { key: 'name', header: 'الحساب' },
          { key: 'balance', header: 'الرصيد', align: 'end' },
        ]}
        rows={expenseRows}
      />
      <p className="text-sm font-semibold">صافي الربح: {formatInvoiceMoney(query.data?.net_profit)}</p>
    </LoadingOrError>
  )
}

function BalanceSheetPanel({ asOfDate }: { asOfDate?: string }) {
  const query = useBalanceSheet(asOfDate)
  const sectionRows = (
    accounts: Array<{ account?: { name_ar?: string | null; code?: string | null } | null; balance?: string | number | null }> | undefined
  ) =>
    (accounts ?? []).map((row) => ({
      name: row.account?.name_ar || row.account?.code || '—',
      balance: moneyCell(row.balance),
    }))
  return (
    <LoadingOrError
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      refetch={() => query.refetch()}
    >
      <h2 className="font-semibold text-slate-800">الأصول</h2>
      <ReportTable
        columns={[
          { key: 'name', header: 'الحساب' },
          { key: 'balance', header: 'الرصيد', align: 'end' },
        ]}
        rows={sectionRows(query.data?.assets?.accounts)}
      />
      <h2 className="font-semibold text-slate-800">الخصوم</h2>
      <ReportTable
        columns={[
          { key: 'name', header: 'الحساب' },
          { key: 'balance', header: 'الرصيد', align: 'end' },
        ]}
        rows={sectionRows(query.data?.liabilities?.accounts)}
      />
      <h2 className="font-semibold text-slate-800">حقوق الملكية</h2>
      <ReportTable
        columns={[
          { key: 'name', header: 'الحساب' },
          { key: 'balance', header: 'الرصيد', align: 'end' },
        ]}
        rows={sectionRows(query.data?.equity?.accounts)}
      />
      <div className="flex flex-wrap gap-4 text-sm font-medium">
        <span>إجمالي الأصول: {formatInvoiceMoney(query.data?.total_assets)}</span>
        <span>
          إجمالي الخصوم وحقوق الملكية:{' '}
          {formatInvoiceMoney(query.data?.total_liabilities_and_equity)}
        </span>
        <span>{query.data?.is_balanced ? 'متوازنة' : 'غير متوازنة'}</span>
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
  const query = useAccountStatement(accountId ?? undefined, { from_date: fromDate, to_date: toDate })
  const rows = (query.data?.entries ?? []).map((entry) => ({
    date: entry.date ?? '—',
    number: entry.entry_number ?? '—',
    description: entry.description ?? '—',
    debit: moneyCell(entry.debit),
    credit: moneyCell(entry.credit),
    balance: moneyCell(entry.balance),
  }))

  return (
    <div className="space-y-4">
      <div className="max-w-md">
        <label className="mb-1 block text-xs text-slate-500">الحساب</label>
        <select
          className="input w-full"
          value={accountId ?? ''}
          onChange={(e) => onAccountChange(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">اختر الحساب</option>
          {postingAccounts.map((account: FinanceAccount) => (
            <option key={account.id} value={account.id}>
              {account.code} — {account.name_ar}
            </option>
          ))}
        </select>
      </div>
      {!accountId ? (
        <div className="card p-8 text-center text-slate-500">اختر حساباً لعرض الكشف</div>
      ) : (
        <LoadingOrError
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          refetch={() => query.refetch()}
        >
          <p className="text-sm text-slate-600">
            رصيد أول المدة: {formatInvoiceMoney(query.data?.opening_balance)} — رصيد آخر المدة:{' '}
            {formatInvoiceMoney(query.data?.closing_balance)}
          </p>
          <ReportTable
            columns={[
              { key: 'date', header: 'التاريخ' },
              { key: 'number', header: 'القيد' },
              { key: 'description', header: 'البيان' },
              { key: 'debit', header: 'مدين', align: 'end' },
              { key: 'credit', header: 'دائن', align: 'end' },
              { key: 'balance', header: 'الرصيد', align: 'end' },
            ]}
            rows={rows}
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
  const query = useClientStatement(clientId ?? undefined, { from_date: fromDate, to_date: toDate })
  const rows = (query.data?.entries ?? []).map((entry) => ({
    date: entry.date ?? '—',
    number: entry.entry_number ?? '—',
    description: entry.description ?? '—',
    debit: moneyCell(entry.debit),
    credit: moneyCell(entry.credit),
    balance: moneyCell(entry.balance),
  }))

  return (
    <div className="space-y-4">
      <div className="max-w-sm">
        <label className="mb-1 block text-xs text-slate-500">العميل</label>
        <ClientSelect value={clientId} onChange={onClientChange} emptyLabel="اختر العميل" />
      </div>
      {!clientId ? (
        <div className="card p-8 text-center text-slate-500">اختر عميلاً لعرض الكشف</div>
      ) : (
        <LoadingOrError
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          refetch={() => query.refetch()}
        >
          <p className="text-sm text-slate-600">
            {formatFinancePartyName(query.data?.client)} — أول المدة:{' '}
            {formatInvoiceMoney(query.data?.opening_balance)} — آخر المدة:{' '}
            {formatInvoiceMoney(query.data?.closing_balance)}
          </p>
          <ReportTable
            columns={[
              { key: 'date', header: 'التاريخ' },
              { key: 'number', header: 'القيد' },
              { key: 'description', header: 'البيان' },
              { key: 'debit', header: 'مدين', align: 'end' },
              { key: 'credit', header: 'دائن', align: 'end' },
              { key: 'balance', header: 'الرصيد', align: 'end' },
            ]}
            rows={rows}
          />
        </LoadingOrError>
      )}
    </div>
  )
}
