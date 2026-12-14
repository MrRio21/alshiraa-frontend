import { Fragment } from 'react'
import { cn } from '@/lib/utils'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { t } from '@/i18n/t'
import type {
  AccountLedgerReport,
  AmountGroup,
  BalanceSheetReport,
  IncomeStatementReport,
  TrialAmounts,
  TrialBalanceReport,
} from '../../types/financialReport.type'

const money = (value: string | number | null | undefined) => (
  <span dir="ltr" className="font-mono">{formatMoney(String(value ?? '0'))}</span>
)

/** Empty cell for a zero amount, so the debit / credit columns read at a glance. */
const cellMoney = (value: string) => (Number(value) ? money(value) : '')

const TRIAL_COLUMNS: (keyof TrialAmounts)[] = ['opening_debit', 'opening_credit', 'debit', 'credit', 'closing_debit', 'closing_credit']

function Period({ from, to }: { from: string; to: string }) {
  return (
    <p className="text-sm text-slate-600">
      {t('من')} <span dir="ltr">{from}</span> {t('إلى')} <span dir="ltr">{to}</span>
    </p>
  )
}

export function TrialBalanceTable({ data }: { data: TrialBalanceReport }) {
  const balanced = data.totals.debit === data.totals.credit && data.totals.closing_debit === data.totals.closing_credit
  return (
    <div className="space-y-2" data-testid="trial-balance-result">
      <Period from={data.from} to={data.to} />
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th rowSpan={2} className="p-2 text-start">{t('الكود')}</th>
              <th rowSpan={2} className="p-2 text-start">{t('الحساب')}</th>
              <th colSpan={2} className="border-s border-slate-200 p-2 text-center">{t('رصيد أول المدة')}</th>
              <th colSpan={2} className="border-s border-slate-200 p-2 text-center">{t('حركة الفترة')}</th>
              <th colSpan={2} className="border-s border-slate-200 p-2 text-center">{t('رصيد آخر المدة')}</th>
            </tr>
            <tr>
              {TRIAL_COLUMNS.map((column, index) => (
                <th key={column} className={cn('p-2 text-start', index % 2 === 0 && 'border-s border-slate-200')}>
                  {index % 2 === 0 ? t('مدين') : t('دائن')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.sections.length === 0 ? (
              <tr><td colSpan={8} className="p-4 text-center text-slate-400">{t('لا توجد أرصدة ولا حركات')}</td></tr>
            ) : data.sections.map((section) => (
              <Fragment key={section.code}>
                <tr className="bg-slate-800 font-semibold text-white">
                  <td className="p-2" colSpan={8}>{section.code} — {section.name}</td>
                </tr>
                {section.groups.map((group) => (
                  <Fragment key={group.code}>
                    <tr className="bg-slate-50 font-semibold text-slate-700">
                      <td className="p-2" colSpan={8}>{group.code} — {group.name}</td>
                    </tr>
                    {group.rows.map((row) => (
                      <Fragment key={row.account_id}>
                        <tr className="border-t border-slate-100">
                          <td className="p-2 font-mono text-slate-500">{row.code}</td>
                          <td className="p-2">{row.name}</td>
                          {TRIAL_COLUMNS.map((column) => <td key={column} className="p-2">{cellMoney(row[column])}</td>)}
                        </tr>
                        {row.parties?.map((party) => (
                          <tr key={`${row.account_id}-${party.party_id ?? 'none'}`} className="text-xs text-slate-500">
                            <td />
                            <td className="p-1 ps-6">{party.name}</td>
                            {TRIAL_COLUMNS.map((column) => <td key={column} className="p-1">{cellMoney(party[column])}</td>)}
                          </tr>
                        ))}
                      </Fragment>
                    ))}
                    <tr className="border-t border-slate-200 font-semibold text-slate-700">
                      <td className="p-2" colSpan={2}>{t('إجمالي')} {group.name}</td>
                      {TRIAL_COLUMNS.map((column) => <td key={column} className="p-2">{money(group.totals[column])}</td>)}
                    </tr>
                  </Fragment>
                ))}
                <tr className="border-t border-slate-300 font-bold text-slate-800">
                  <td className="p-2" colSpan={2}>{t('إجمالي')} {section.name}</td>
                  {TRIAL_COLUMNS.map((column) => <td key={column} className="p-2">{money(section.totals[column])}</td>)}
                </tr>
              </Fragment>
            ))}
            <tr className="border-t border-slate-200 bg-slate-800 font-bold text-white" data-testid="trial-balance-totals">
              <td className="p-2" colSpan={2}>{t('الإجمالي')}</td>
              {TRIAL_COLUMNS.map((column) => <td key={column} className="p-2">{money(data.totals[column])}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      {!balanced ? <p className="text-sm text-red-600">{t('الميزان غير متوازن: المدين لا يساوي الدائن.')}</p> : null}
    </div>
  )
}

/** One block of an income statement or balance sheet: its groups, accounts (and parties), and total. */
function AmountBlock({ title, groups, total, extra }: { title: string; groups: AmountGroup[]; total: string; extra?: { label: string; amount: string } }) {
  return (
    <>
      <tr className="bg-slate-800 font-semibold text-white">
        <td className="p-2" colSpan={3}>{title}</td>
      </tr>
      {groups.map((group) => (
        <Fragment key={group.code}>
          <tr className="bg-slate-50 font-semibold text-slate-700">
            <td className="p-2" colSpan={3}>{group.code} — {group.name}</td>
          </tr>
          {group.rows.map((row) => (
            <Fragment key={row.account_id}>
              <tr className="border-t border-slate-100">
                <td className="p-2 font-mono text-slate-500">{row.code}</td>
                <td className="p-2">{row.name}</td>
                <td className="p-2">{money(row.amount)}</td>
              </tr>
              {row.parties?.map((party) => (
                <tr key={`${row.account_id}-${party.party_id ?? 'none'}`} className="text-xs text-slate-500">
                  <td />
                  <td className="p-1 ps-6">{party.name}</td>
                  <td className="p-1">{money(party.amount)}</td>
                </tr>
              ))}
            </Fragment>
          ))}
          <tr className="border-t border-slate-200 font-semibold text-slate-700">
            <td className="p-2" colSpan={2}>{t('إجمالي')} {group.name}</td>
            <td className="p-2">{money(group.totals.amount)}</td>
          </tr>
        </Fragment>
      ))}
      {extra ? (
        <tr className="border-t border-slate-100">
          <td />
          <td className="p-2">{extra.label}</td>
          <td className="p-2">{money(extra.amount)}</td>
        </tr>
      ) : null}
      <tr className="border-t border-slate-300 font-bold text-slate-800">
        <td className="p-2" colSpan={2}>{t('إجمالي')} {title}</td>
        <td className="p-2">{money(total)}</td>
      </tr>
    </>
  )
}

function AmountTable({ children, footer }: { children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="w-28 p-2 text-start">{t('الكود')}</th>
            <th className="p-2 text-start">{t('الحساب')}</th>
            <th className="w-44 p-2 text-start">{t('المبلغ')}</th>
          </tr>
        </thead>
        <tbody>
          {children}
          {footer}
        </tbody>
      </table>
    </div>
  )
}

export function IncomeStatementResult({ data }: { data: IncomeStatementReport }) {
  const loss = Number(data.net_profit) < 0
  return (
    <div className="space-y-2" data-testid="income-statement-result">
      <Period from={data.from} to={data.to} />
      <AmountTable
        footer={(
          <tr className="bg-slate-800 font-bold text-white">
            <td className="p-2" colSpan={2}>{loss ? t('صافي الخسارة') : t('صافي الربح')}</td>
            <td className="p-2" data-testid="net-profit">{money(data.net_profit)}</td>
          </tr>
        )}
      >
        <AmountBlock title={t('الإيرادات')} groups={data.revenue} total={data.total_revenue} />
        <AmountBlock title={t('المصروفات')} groups={data.expenses} total={data.total_expenses} />
      </AmountTable>
    </div>
  )
}

export function BalanceSheetResult({ data }: { data: BalanceSheetReport }) {
  return (
    <div className="space-y-2" data-testid="balance-sheet-result">
      <p className="text-sm text-slate-600">{t('حتى تاريخ')} <span dir="ltr">{data.as_of}</span></p>
      <AmountTable
        footer={(
          <tr className="bg-slate-800 font-bold text-white">
            <td className="p-2" colSpan={2}>{t('إجمالي الخصوم وحقوق الملكية')}</td>
            <td className="p-2">{money(data.total_liabilities_equity)}</td>
          </tr>
        )}
      >
        <AmountBlock title={t('الأصول')} groups={data.assets} total={data.total_assets} />
        <AmountBlock title={t('الخصوم')} groups={data.liabilities} total={data.total_liabilities} />
        <AmountBlock
          title={t('حقوق الملكية')}
          groups={data.equity}
          total={data.total_equity}
          extra={Number(data.unclosed_profit) ? { label: t('أرباح لم تُقفل بعد'), amount: data.unclosed_profit } : undefined}
        />
      </AmountTable>
      {data.balanced ? (
        <p className="text-sm text-emerald-700">{t('الأصول = الخصوم + حقوق الملكية')}</p>
      ) : (
        <p className="text-sm text-red-600">{t('الأصول لا تساوي الخصوم وحقوق الملكية.')}</p>
      )}
    </div>
  )
}

export function AccountLedgerTable({ data }: { data: AccountLedgerReport }) {
  return (
    <div className="space-y-2" data-testid="ledger-result">
      <p className="text-sm text-slate-600">
        <span className="font-semibold text-slate-800">{data.party.name}</span>
        <span className="ms-1 font-mono text-slate-400">· {data.party.code}</span>
        <span className="ms-3">{t('من')} <span dir="ltr">{data.from}</span> {t('إلى')} <span dir="ltr">{data.to}</span></span>
      </p>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-2 text-start">{t('التاريخ')}</th>
              <th className="p-2 text-start">{t('المستند')}</th>
              <th className="p-2 text-start">{t('الرقم')}</th>
              <th className="p-2 text-start">{t('البيان')}</th>
              <th className="p-2 text-start">{t('مدين')}</th>
              <th className="p-2 text-start">{t('دائن')}</th>
              <th className="p-2 text-start">{t('الرصيد')}</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-100 bg-slate-50/50">
              <td className="p-2 font-semibold" colSpan={6}>{t('رصيد أول المدة')}</td>
              <td className="p-2 font-semibold">{money(data.opening)}</td>
            </tr>
            {data.lines.length === 0 ? (
              <tr><td colSpan={7} className="p-4 text-center text-slate-400">{t('لا توجد حركات في الفترة')}</td></tr>
            ) : data.lines.map((line, index) => (
              <tr key={`${line.number}-${index}`} className="border-t border-slate-100">
                <td className="p-2" dir="ltr">{line.date}</td>
                <td className="p-2">{line.document}</td>
                <td className="p-2 font-mono">{line.number}</td>
                <td className="p-2 text-slate-600">{line.description ?? '—'}</td>
                <td className="p-2">{cellMoney(line.debit)}</td>
                <td className="p-2">{cellMoney(line.credit)}</td>
                <td className="p-2">{money(line.balance)}</td>
              </tr>
            ))}
            <tr className="border-t border-slate-200 bg-slate-800 font-bold text-white">
              <td className="p-2" colSpan={4}>{t('الإجمالي / رصيد آخر المدة')}</td>
              <td className="p-2">{money(data.total_debit)}</td>
              <td className="p-2">{money(data.total_credit)}</td>
              <td className="p-2" data-testid="ledger-closing">{money(data.closing)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">{data.normal === 'debit' ? t('الرصيد مدين بطبيعته.') : t('الرصيد دائن بطبيعته.')}</p>
    </div>
  )
}
