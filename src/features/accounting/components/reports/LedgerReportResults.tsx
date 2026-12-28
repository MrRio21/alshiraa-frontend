import { formatDate } from '@/lib/formatDate'
import { Fragment } from 'react'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import { formatAmount } from '../shared/formatAmount'
import { REPORT_EMPTY_CELL, REPORT_GROUP_ROW, REPORT_HEAD, REPORT_ROW, REPORT_SECTION_ROW, REPORT_SUBTOTAL_ROW, REPORT_TABLE, REPORT_TOTAL_ROW, REPORT_WRAP } from '../shared/reportStyles'
import { sideColumns, sideLabel } from './reportSide'
import { SideBadge, SideSummary } from './ReportSideParts'
import type {
  AccountLedgerReport,
  AmountGroup,
  BalanceSheetReport,
  IncomeStatementReport,
  ReportSide,
  TrialAmounts,
  TrialBalanceReport,
} from '../../types/financialReport.type'

const money = (value: string | number | null | undefined) => (
  <span dir="ltr" className="font-mono tabular-nums">{formatAmount(value ?? '0')}</span>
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
  const sides = sideColumns(data)
  const span = 8 + sides.length
  const balanced = data.totals.debit === data.totals.credit && data.totals.closing_debit === data.totals.closing_credit
  return (
    <div className="space-y-2" data-testid="trial-balance-result">
      <Period from={formatDate(data.from)} to={formatDate(data.to)} />
      <div className={REPORT_WRAP}>
        <table className={REPORT_TABLE}>
          <thead className={REPORT_HEAD}>
            <tr>
              <th rowSpan={2} className="p-2 text-start">{t('الكود')}</th>
              <th rowSpan={2} className="p-2 text-start">{t('الحساب')}</th>
              <th colSpan={2} className="border-s border-slate-200 p-2 text-center">{t('رصيد أول المدة')}</th>
              <th colSpan={2} className="border-s border-slate-200 p-2 text-center">{t('حركة الفترة')}</th>
              <th colSpan={2} className="border-s border-slate-200 p-2 text-center">{t('رصيد آخر المدة')}</th>
              {sides.length > 0 && <th colSpan={sides.length} className="border-s border-slate-200 p-2 text-center">{t('توزيع رصيد آخر المدة')}</th>}
            </tr>
            <tr>
              {TRIAL_COLUMNS.map((column, index) => (
                <th key={column} className={cn('p-2 text-start', index % 2 === 0 && 'border-s border-slate-200')}>
                  {index % 2 === 0 ? t('مدين') : t('دائن')}
                </th>
              ))}
              {sides.map((side, index) => <th key={side} className={cn('p-2 text-start', index === 0 && 'border-s border-slate-200')}>{sideLabel(side)}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.sections.length === 0 ? (
              <tr><td colSpan={span} className={REPORT_EMPTY_CELL}>{t('لا توجد أرصدة ولا حركات')}</td></tr>
            ) : data.sections.map((section) => (
              <Fragment key={section.code}>
                <tr className={REPORT_SECTION_ROW}>
                  <td className="p-2" colSpan={span}>{section.code} — {section.name}</td>
                </tr>
                {section.groups.map((group) => (
                  <Fragment key={group.code}>
                    <tr className={REPORT_GROUP_ROW}>
                      <td className="p-2" colSpan={span}>{group.code} — {group.name}</td>
                    </tr>
                    {group.rows.map((row) => (
                      <Fragment key={row.account_id}>
                        <tr className={REPORT_ROW}>
                          <td className="p-2 font-mono text-slate-500">{row.code}</td>
                          <td className="p-2">{row.name}</td>
                          {TRIAL_COLUMNS.map((column) => <td key={column} className="p-2">{cellMoney(row[column])}</td>)}
                          {sides.map((side) => <td key={side} className="p-2">{cellMoney(row[side] ?? '0')}</td>)}
                        </tr>
                        {row.parties?.map((party) => (
                          <tr key={`${row.account_id}-${party.party_id ?? 'none'}`} className="text-xs text-slate-500">
                            <td />
                            <td className="p-1 ps-6">{party.name}</td>
                            {TRIAL_COLUMNS.map((column) => <td key={column} className="p-1">{cellMoney(party[column])}</td>)}
                            {sides.length > 0 && <td colSpan={sides.length} />}
                          </tr>
                        ))}
                      </Fragment>
                    ))}
                    <tr className={REPORT_SUBTOTAL_ROW}>
                      <td className="p-2" colSpan={2}>{t('إجمالي')} {group.name}</td>
                      {TRIAL_COLUMNS.map((column) => <td key={column} className="p-2">{money(group.totals[column])}</td>)}
                      {sides.map((side) => <td key={side} className="p-2">{money(group.totals[side])}</td>)}
                    </tr>
                  </Fragment>
                ))}
                <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-800">
                  <td className="p-2" colSpan={2}>{t('إجمالي')} {section.name}</td>
                  {TRIAL_COLUMNS.map((column) => <td key={column} className="p-2">{money(section.totals[column])}</td>)}
                  {sides.map((side) => <td key={side} className="p-2">{money(section.totals[side])}</td>)}
                </tr>
              </Fragment>
            ))}
            <tr className={REPORT_TOTAL_ROW} data-testid="trial-balance-totals">
              <td className="p-2" colSpan={2}>{t('الإجمالي')}</td>
              {TRIAL_COLUMNS.map((column) => <td key={column} className="p-2">{money(data.totals[column])}</td>)}
              {sides.length > 0 && <td colSpan={sides.length} />}
            </tr>
          </tbody>
        </table>
      </div>
      {!balanced ? <p className="text-sm text-red-600">{t('الميزان غير متوازن: المدين لا يساوي الدائن.')}</p> : null}
    </div>
  )
}

/** One block of an income statement or balance sheet: its groups, accounts (and parties), and total. */
function AmountBlock({ title, groups, total, totals, extra, sides }: {
  title: string
  groups: AmountGroup[]
  total: string
  /** The total of each side. */
  totals: (side: ReportSide) => string | undefined
  extra?: { label: string; amount: string; amounts: (side: ReportSide) => string | undefined }
  sides: ReportSide[]
}) {
  const span = 3 + sides.length
  const split = (amount: (side: ReportSide) => string | undefined, show: (value: string) => React.ReactNode = money) =>
    sides.map((side) => <td key={side} className="p-2">{show(amount(side) ?? '0')}</td>)
  return (
    <>
      <tr className={REPORT_SECTION_ROW}>
        <td className="p-2" colSpan={span}>{title}</td>
      </tr>
      {groups.map((group) => (
        <Fragment key={group.code}>
          <tr className={REPORT_GROUP_ROW}>
            <td className="p-2" colSpan={span}>{group.code} — {group.name}</td>
          </tr>
          {group.rows.map((row) => (
            <Fragment key={row.account_id}>
              <tr className={REPORT_ROW}>
                <td className="p-2 font-mono text-slate-500">{row.code}</td>
                <td className="p-2">{row.name}</td>
                {split((side) => row[side], cellMoney)}
                <td className="p-2">{money(row.amount)}</td>
              </tr>
              {row.parties?.map((party) => (
                <tr key={`${row.account_id}-${party.party_id ?? 'none'}`} className="text-xs text-slate-500">
                  <td />
                  <td className="p-1 ps-6">{party.name}</td>
                  {sides.length > 0 && <td colSpan={sides.length} />}
                  <td className="p-1">{money(party.amount)}</td>
                </tr>
              ))}
            </Fragment>
          ))}
          <tr className={REPORT_SUBTOTAL_ROW}>
            <td className="p-2" colSpan={2}>{t('إجمالي')} {group.name}</td>
            {split((side) => group.totals[side])}
            <td className="p-2">{money(group.totals.amount)}</td>
          </tr>
        </Fragment>
      ))}
      {extra ? (
        <tr className={REPORT_ROW}>
          <td />
          <td className="p-2">{extra.label}</td>
          {split(extra.amounts)}
          <td className="p-2">{money(extra.amount)}</td>
        </tr>
      ) : null}
      <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-800">
        <td className="p-2" colSpan={2}>{t('إجمالي')} {title}</td>
        {split(totals)}
        <td className="p-2">{money(total)}</td>
      </tr>
    </>
  )
}

function AmountTable({ sides, children, footer }: { sides: ReportSide[]; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className={REPORT_WRAP}>
      <table className={REPORT_TABLE}>
        <thead className={REPORT_HEAD}>
          <tr>
            <th className="w-28 p-2 text-start">{t('الكود')}</th>
            <th className="min-w-32 p-2 text-start">{t('الحساب')}</th>
            {sides.map((side) => <th key={side} className="p-2 text-start">{sideLabel(side)}</th>)}
            <th className={cn('p-2 text-start', sides.length === 0 && 'w-44')}>{sides.length > 0 ? t('الإجمالي') : t('المبلغ')}</th>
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
  const sides = sideColumns(data)
  return (
    <div className="space-y-2" data-testid="income-statement-result">
      <Period from={formatDate(data.from)} to={formatDate(data.to)} />
      <AmountTable
        sides={sides}
        footer={(
          <tr className={REPORT_TOTAL_ROW}>
            <td className="p-2" colSpan={2}>{loss ? t('صافي الخسارة') : t('صافي الربح')}</td>
            {sides.map((side) => <td key={side} className="p-2" data-testid={`net-profit-${side}`}>{money(data.sides?.[side].net_profit)}</td>)}
            <td className="p-2" data-testid="net-profit">{money(data.net_profit)}</td>
          </tr>
        )}
      >
        <AmountBlock title={t('الإيرادات')} groups={data.revenue} total={data.total_revenue} totals={(side) => data.sides?.[side].revenue} sides={sides} />
        <AmountBlock title={t('المصروفات')} groups={data.expenses} total={data.total_expenses} totals={(side) => data.sides?.[side].expenses} sides={sides} />
      </AmountTable>
    </div>
  )
}

export function BalanceSheetResult({ data }: { data: BalanceSheetReport }) {
  const sides = sideColumns(data)
  return (
    <div className="space-y-2" data-testid="balance-sheet-result">
      <p className="text-sm text-slate-600">{t('حتى تاريخ')} <span dir="ltr">{formatDate(data.as_of)}</span></p>
      <AmountTable
        sides={sides}
        footer={(
          <tr className={REPORT_TOTAL_ROW}>
            <td className="p-2" colSpan={2}>{t('إجمالي الخصوم وحقوق الملكية')}</td>
            {sides.map((side) => <td key={side} className="p-2">{money(data.sides?.[side].liabilities_equity)}</td>)}
            <td className="p-2">{money(data.total_liabilities_equity)}</td>
          </tr>
        )}
      >
        <AmountBlock title={t('الأصول')} groups={data.assets} total={data.total_assets} totals={(side) => data.sides?.[side].assets} sides={sides} />
        <AmountBlock title={t('الخصوم')} groups={data.liabilities} total={data.total_liabilities} totals={(side) => data.sides?.[side].liabilities} sides={sides} />
        <AmountBlock
          title={t('حقوق الملكية')}
          groups={data.equity}
          total={data.total_equity}
          totals={(side) => data.sides?.[side].equity}
          sides={sides}
          extra={Number(data.unclosed_profit) ? { label: t('أرباح لم تُقفل بعد'), amount: data.unclosed_profit, amounts: (side) => data.sides?.[side].unclosed_profit } : undefined}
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
  const sided = data.lines.some((line) => line.side)
  const lead = sided ? 5 : 4
  return (
    <div className="space-y-2" data-testid="ledger-result">
      <p className="text-sm text-slate-600">
        <span className="font-semibold text-slate-800">{data.party.name}</span>
        <span className="ms-1 font-mono text-slate-400">· {data.party.code}</span>
        <span className="ms-3">{t('من')} <span dir="ltr">{formatDate(data.from)}</span> {t('إلى')} <span dir="ltr">{formatDate(data.to)}</span></span>
      </p>
      {data.sides ? <SideSummary sides={data.sides} total={data.closing} totalLabel={t('رصيد آخر المدة')} /> : null}
      <div className={REPORT_WRAP}>
        <table className={REPORT_TABLE}>
          <thead className={REPORT_HEAD}>
            <tr>
              <th className="p-2 text-start">{t('التاريخ')}</th>
              <th className="p-2 text-start">{t('المستند')}</th>
              <th className="p-2 text-start">{t('الرقم')}</th>
              {sided && <th className="p-2 text-start">{t('تبع')}</th>}
              <th className="p-2 text-start">{t('البيان')}</th>
              <th className="p-2 text-start">{t('مدين')}</th>
              <th className="p-2 text-start">{t('دائن')}</th>
              <th className="p-2 text-start">{t('الرصيد')}</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-100 bg-amber-50/60">
              <td className="p-2 font-semibold" colSpan={lead + 2}>{t('رصيد أول المدة')}</td>
              <td className="p-2 font-semibold">{money(data.opening)}</td>
            </tr>
            {data.lines.length === 0 ? (
              <tr><td colSpan={lead + 3} className={REPORT_EMPTY_CELL}>{t('لا توجد حركات في الفترة')}</td></tr>
            ) : data.lines.map((line, index) => (
              <tr key={`${line.number}-${index}`} className={REPORT_ROW}>
                <td className="p-2" dir="ltr">{formatDate(line.date)}</td>
                <td className="p-2">{line.document}</td>
                <td className="whitespace-nowrap p-2 font-mono">{line.number}</td>
                {sided && <td className="p-2">{line.side && <SideBadge side={line.side} yard={line.yard} />}</td>}
                <td className="p-2 text-slate-600">{line.description ?? '—'}</td>
                <td className="p-2">{cellMoney(line.debit)}</td>
                <td className="p-2">{cellMoney(line.credit)}</td>
                <td className="p-2">{money(line.balance)}</td>
              </tr>
            ))}
            <tr className={REPORT_TOTAL_ROW}>
              <td className="p-2" colSpan={lead}>{t('الإجمالي / رصيد آخر المدة')}</td>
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
