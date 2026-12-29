import { formatDate } from '@/lib/formatDate'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BarChart3, Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { SelectField } from '@/components/ui/select-field'
import { Label } from '@/components/ui/label'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { ShipmentProfitabilityTable } from './ShipmentProfitabilityResults'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportVehicleSelect } from '@/features/transport/components/shared/TransportVehicleSelect'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { formatAmount } from '../shared/formatAmount'
import { REPORT_EMPTY_CELL, REPORT_HEAD, REPORT_ROW, REPORT_TABLE, REPORT_TOTAL_ROW, REPORT_WRAP } from '../shared/reportStyles'
import { useExpenseParties } from '../../hooks/useServiceExpenses'
import type { AccountKind } from '../../types/account.type'
import { useAvailableFinancialReports, useFinancialReport, useReportDrivers, useReportYards, useYardReportOptions } from '../../hooks/useFinancialReports'
import { useCurrentYardOf } from '../../hooks/useYardAccounting'
import type {
  AgingBucket,
  AgingReport,
  FinancialReportKey,
  FinancialReportOption,
  FinancialReportParams,
  FinancialReportResult,
  ReportScope,
  ReportSide,
  StatementReport,
  VehicleReport,
  YardReportOptions,
} from '../../types/financialReport.type'
import { AccountSelect } from '../expenses/AccountSelect'
import { AccountLedgerTable, BalanceSheetResult, IncomeStatementResult, TrialBalanceTable } from './LedgerReportResults'
import { sideLabel } from './reportSide'
import { SideBadge, SideSummary } from './ReportSideParts'
import { today } from '../expenses/expenseFormUtils'
import { printFinancialReport } from '../vouchers/printPdf'

const BUCKET_LABELS: Record<AgingBucket, string> = {
  days_90: 'حتى 90 يوم',
  days_180: '91 – 180 يوم',
  days_360: '181 – 360 يوم',
  over_360: 'أكثر من 360 يوم',
}

const PARTY_LABELS: Record<NonNullable<FinancialReportOption['party']>, string> = {
  client: 'العميل',
  supplier: 'المورد',
  carrier: 'الناقل',
  driver: 'السائق',
  vehicle: 'المركبة',
  account: 'الحساب',
}

const ALL_ACCOUNT_KINDS: AccountKind[] = ['general', 'cash_box', 'bank', 'wallet', 'partner_current', 'expense']

function monthStart(): string {
  return `${today().slice(0, 8)}01`
}

/**
 * One page for every financial report: pick the report, its party and period, then view or print.
 * The yards (`of`) have their own page, over the user's yards alone.
 */
export function FinancialReportsPage({ of = 'company' }: { of?: ReportScope }) {
  const ofYards = of === 'yards'
  const { data: reports = [], isLoading } = useAvailableFinancialReports(of)
  // A link from a client's or supplier's page names the report and the party.
  const [searchParams] = useSearchParams()
  const linkedReport = searchParams.get('report') as FinancialReportKey | null
  const linkedParty = Number(searchParams.get('party_id')) || null
  const [reportKey, setReportKey] = useState<FinancialReportKey | null>(linkedReport)
  const report = reports.find((option) => option.key === reportKey) ?? reports[0] ?? null
  const [partyId, setPartyId] = useState<number | null>(linkedParty)
  const [from, setFrom] = useState(monthStart())
  const [to, setTo] = useState(today())
  const [asOf, setAsOf] = useState(today())
  const [showParties, setShowParties] = useState(false)
  const { data: companyYards = [] } = useReportYards(!ofYards && Boolean(report?.sides))
  const { data: yardOptions } = useYardReportOptions(ofYards)
  const yards = ofYards ? (yardOptions?.yards ?? []) : companyYards
  const current = useCurrentYardOf(yards)
  const [picked, setPicked] = useState<string | null>(ofYards && !linkedParty ? null : '')
  /** '' everything the page covers, a side, or a yard's id. The yards' page opens on the current yard. */
  const scope = picked ?? (yards.length > 1 ? String(current.yardId ?? '') : '')
  const setScope = (value: string) => {
    setPicked(value)
    if (ofYards && Number(value)) current.choose(Number(value))
  }
  const [submitted, setSubmitted] = useState<{ key: FinancialReportKey; params: FinancialReportParams } | null>(
    linkedReport && linkedParty ? { key: linkedReport, params: { party_id: linkedParty, from: monthStart(), to: today() } } : null,
  )
  const [formError, setFormError] = useState<string | null>(null)

  const result = useFinancialReport(submitted?.key ?? null, submitted?.params ?? null, of)

  const params = (): FinancialReportParams | null => {
    if (!report) return null
    if (!partyId && !report.party_optional && report.party) {
      setFormError(t('اختر') + ' ' + t(PARTY_LABELS[report.party]))
      return null
    }
    if (report.period === 'range' && (!from || !to || to < from)) {
      setFormError(t('اختر فترة صحيحة (من / إلى)'))
      return null
    }
    setFormError(null)
    const party = report.party ? { party_id: partyId } : {}
    const parties = report.parties_option && showParties ? { show_parties: 1 as const } : {}
    const sides = report.sides && scope ? (Number(scope) ? { yard_id: Number(scope) } : { side: scope as ReportSide }) : {}
    const filters = { ...party, ...parties, ...sides }
    return report.period === 'as_of' ? { ...filters, as_of: asOf } : { ...filters, from, to }
  }

  const onShow = () => {
    const query = params()
    if (report && query) setSubmitted({ key: report.key, params: query })
  }

  const onPrint = () => {
    const query = params()
    if (report && query) void printFinancialReport(report.key, query, of)
  }

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-6 w-6 text-slate-500" />
        <h1 className="text-xl font-bold text-slate-800">{ofYards ? t('تقارير الساحات') : t('التقارير المالية')}</h1>
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4" data-testid="financial-report-filters">
        {isLoading ? <Loader2 className="h-5 w-5 animate-spin text-slate-400" /> : null}
        {!isLoading && reports.length === 0 ? <p className="text-sm text-slate-500">{t('لا توجد تقارير متاحة لصلاحياتك')}</p> : null}
        {report ? (
          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:flex xl:flex-wrap xl:[&>*]:min-w-44 xl:[&>*:not(:last-child)]:flex-1">
            <div className="space-y-2">
              <Label htmlFor="fr-report">{t('التقرير')}</Label>
              <SelectField<FinancialReportKey>
                id="fr-report"
                allowEmpty={false}
                searchPlaceholder={t('ابحث باسم التقرير...')}
                options={reports.map((option) => ({ value: option.key, label: option.label }))}
                value={report.key}
                onChange={(key) => {
                  const next = reports.find((option) => option.key === key)
                  if (!next) return
                  setReportKey(next.key)
                  if (next.party !== report.party) setPartyId(null)
                  if (scope === 'general' && next.party && next.party !== 'account') setScope('')
                  setSubmitted(null)
                  setFormError(null)
                }}
              />
            </div>
            {report.party ? (
              <div className="space-y-2">
                <Label>
                  {t(PARTY_LABELS[report.party])}
                  {report.party_optional ? <span className="ms-1 text-xs text-slate-400">({t('اختياري')})</span> : <span className="text-red-500"> *</span>}
                </Label>
                {ofYards ? <YardPartyPicker report={report} options={yardOptions} value={partyId} onChange={setPartyId} /> : <PartyPicker report={report} value={partyId} onChange={setPartyId} />}
              </div>
            ) : report.parties_option ? (
              <label className="flex min-h-[42px] items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" className="h-4 w-4" checked={showParties} onChange={(event) => setShowParties(event.target.checked)} />
                {ofYards ? t('إظهار العملاء والموردين') : t('إظهار العملاء والموردين والناقلين')}
              </label>
            ) : null}
            {ofYards && yards.length > 1 ? (
              <div className="space-y-2">
                <Label htmlFor="fr-yard">{t('الساحة')}</Label>
                <select id="fr-yard" className="input w-full" value={scope} onChange={(event) => setScope(event.target.value)}>
                  <option value="">{t('كل الساحات')}</option>
                  {yards.map((yard) => <option key={yard.id} value={yard.id}>{localizedName(yard)}</option>)}
                </select>
              </div>
            ) : null}
            {report.sides && !ofYards ? (
              <div className="space-y-2">
                <Label htmlFor="fr-scope">{t('تبع')}</Label>
                <select id="fr-scope" className="input w-full" value={scope} onChange={(event) => setScope(event.target.value)}>
                  <option value="">{t('الكل')}</option>
                  <option value="transport">{t('النقل')}</option>
                  <option value="yards">{t('كل الساحات')}</option>
                  {!report.party || report.party === 'account' ? <option value="general">{t('عام')}</option> : null}
                  {yards.length > 0 ? (
                    <optgroup label={t('ساحة واحدة')}>
                      {yards.map((yard) => <option key={yard.id} value={yard.id}>{localizedName(yard)}</option>)}
                    </optgroup>
                  ) : null}
                </select>
              </div>
            ) : null}
            {report.period === 'as_of' ? (
              <div className="space-y-2">
                <Label htmlFor="fr-as-of">{t('حتى تاريخ')}</Label>
                <FieldInput id="fr-as-of" type="date" value={asOf} onChange={(event) => setAsOf(event.target.value)} />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 xl:!min-w-[19rem]">
                <div className="space-y-2">
                  <Label htmlFor="fr-from">{t('من')}</Label>
                  <FieldInput id="fr-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fr-to">{t('إلى')}</Label>
                  <FieldInput id="fr-to" type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} />
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <Button type="button" onClick={onShow} disabled={result.isFetching}>
                {result.isFetching ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : null}
                {t('عرض')}
              </Button>
              <Button type="button" variant="outline" onClick={onPrint}>
                <Printer className="ms-1 h-4 w-4" />
                {t('طباعة PDF')}
              </Button>
            </div>
          </div>
        ) : null}
        {formError ? <p className="text-sm text-red-500">{formError}</p> : null}
      </div>

      {result.isError ? <p className="text-sm text-red-500">{t('تعذر تحميل التقرير')}</p> : null}
      {result.data && submitted ? <ReportResult data={result.data} /> : null}
    </TransportListPageLayout>
  )
}

/** The client, supplier or account of a yards' report. */
function YardPartyPicker({ report, options, value, onChange }: { report: FinancialReportOption; options: YardReportOptions | undefined; value: number | null; onChange: (id: number | null) => void }) {
  if (report.party === 'client') {
    return <ClientSelect activity="yards" value={value} onChange={onChange} allowEmpty={report.party_optional} emptyLabel={t('كل العملاء')} />
  }
  const account = report.party === 'account'

  return (
    <SelectField
      id="fr-party"
      options={account
        ? (options?.accounts ?? []).map((item) => ({ value: item.id, label: item.name }))
        : (options?.suppliers ?? []).map((item) => ({ value: item.id, label: localizedName(item) }))}
      loading={!options}
      value={value}
      onChange={onChange}
      allowEmpty={report.party_optional}
      placeholder={account ? t('— اختر الحساب —') : report.party_optional ? t('كل الموردين') : t('— اختر —')}
      searchPlaceholder={account ? t('ابحث برقم الحساب أو اسمه...') : t('ابحث بالاسم...')}
    />
  )
}

function PartyPicker({ report, value, onChange }: { report: FinancialReportOption; value: number | null; onChange: (id: number | null) => void }) {
  const partyType = report.party === 'supplier' || report.party === 'carrier' ? report.party : null
  const { data: parties = [], isLoading } = useExpenseParties(partyType ?? 'supplier', partyType !== null)
  const { data: drivers = [], isLoading: driversLoading } = useReportDrivers(report.party === 'driver')

  if (report.party === 'client') {
    return <ClientSelect value={value} onChange={onChange} allowEmpty={report.party_optional} emptyLabel={t('كل العملاء')} />
  }
  if (report.party === 'account') {
    return <AccountSelect id="fr-account" kinds={ALL_ACCOUNT_KINDS} value={value} onChange={onChange} />
  }
  if (report.party === 'driver') {
    return (
      <SelectField
        id="fr-driver"
        options={drivers.map((driver) => ({ value: driver.id, label: driver.name }))}
        loading={driversLoading}
        disabled={driversLoading}
        value={value}
        onChange={onChange}
        placeholder={t('— اختر السائق —')}
        searchPlaceholder={t('ابحث بالاسم أو الكود...')}
      />
    )
  }
  if (report.party === 'vehicle') {
    return <TransportVehicleSelect value={value} onChange={(id) => onChange(id)} activeOnly={false} placeholder={t('— اختر المركبة —')} />
  }
  return (
    <SelectField
      id="fr-party"
      options={parties.map((party) => ({ value: party.id, label: party.name }))}
      loading={isLoading}
      disabled={isLoading}
      value={value}
      onChange={onChange}
      allowEmpty={report.party_optional}
      placeholder={report.party_optional ? (report.party === 'carrier' ? t('كل الناقلين') : t('كل الموردين')) : t('— اختر —')}
      searchPlaceholder={t('ابحث بالاسم...')}
    />
  )
}

function ReportResult({ data }: { data: FinancialReportResult }) {
  switch (data.report) {
    case 'client-aging':
    case 'supplier-aging':
    case 'carrier-aging':
      return <AgingTable data={data} />
    case 'vehicle-report':
      return <VehicleResult data={data} />
    case 'trial-balance':
      return <TrialBalanceTable data={data} />
    case 'income-statement':
      return <IncomeStatementResult data={data} />
    case 'balance-sheet':
      return <BalanceSheetResult data={data} />
    case 'account-ledger':
      return <AccountLedgerTable data={data} />
    case 'shipment-profitability':
      return <ShipmentProfitabilityTable data={data} />
    default:
      return <StatementTable data={data as StatementReport} />
  }
}

const money = (value: string | number | null | undefined) => (
  <span dir="ltr" className="font-mono tabular-nums">{formatAmount(value ?? '0')}</span>
)

function StatementTable({ data }: { data: StatementReport }) {
  const sided = data.lines.some((line) => line.side)
  // Yard documents have no shipment.
  const shipments = data.side !== 'yards'
  const lead = 4 + (sided ? 1 : 0) + (shipments ? 1 : 0)
  return (
    <div className="space-y-2" data-testid="statement-result">
      <p className="text-sm text-slate-600">
        <span className="font-semibold text-slate-800">{data.party.name}</span>
        {data.party.code ? <span className="ms-1 text-slate-400">· {data.party.code}</span> : null}
        <span className="ms-3">{t('من')} {formatDate(data.from)} {t('إلى')} {formatDate(data.to)}</span>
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
              {shipments && <th className="p-2 text-start">{t('الشحنة')}</th>}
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
                {shipments && <td className="p-2 font-mono">{line.shipment ?? '—'}</td>}
                <td className="p-2 text-slate-600">{line.description ?? '—'}</td>
                <td className="p-2">{Number(line.debit) ? money(line.debit) : ''}</td>
                <td className="p-2">{Number(line.credit) ? money(line.credit) : ''}</td>
                <td className="p-2">{money(line.balance)}</td>
              </tr>
            ))}
            <tr className={REPORT_TOTAL_ROW}>
              <td className="p-2" colSpan={lead}>{t('الإجمالي / رصيد آخر المدة')}</td>
              <td className="p-2">{money(data.total_debit)}</td>
              <td className="p-2">{money(data.total_credit)}</td>
              <td className="p-2" data-testid="statement-closing">{money(data.closing)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        {data.normal === 'debit' ? t('الرصيد = المستحق على العميل.') : t('الرصيد = المستحق علينا.')}
        {data.deposits_balance !== null ? <> · {t('رصيد أمانات العميل')}: {money(data.deposits_balance)}</> : null}
      </p>
    </div>
  )
}

const AGING_PARTY_LABELS: Record<AgingReport['report'], string> = {
  'client-aging': 'العميل',
  'supplier-aging': 'المورد',
  'carrier-aging': 'الناقل',
}

function AgingTable({ data }: { data: AgingReport }) {
  const split = data.side === null && data.totals.transport !== undefined
  const columns = useMemo(() => [...(split ? (['transport', 'yards'] as const) : []), 'balance' as const, 'not_due' as const, ...data.buckets], [data.buckets, split])
  const label = (key: (typeof columns)[number]) => (key === 'transport' || key === 'yards' ? sideLabel(key) : key === 'balance' ? (split ? t('الإجمالي') : t('الرصيد')) : key === 'not_due' ? t('غير مستحقة') : t(BUCKET_LABELS[key]))

  return (
    <div className="space-y-2" data-testid="aging-result">
      <p className="text-sm text-slate-600">{t('حتى تاريخ')} <span dir="ltr">{formatDate(data.as_of)}</span> · {t('يُحسب عمر الدين من تاريخ استحقاق الفاتورة.')}</p>
      <div className={REPORT_WRAP}>
        <table className={REPORT_TABLE}>
          <thead className={REPORT_HEAD}>
            <tr>
              <th className="p-2 text-start">#</th>
              <th className="p-2 text-start">{t(AGING_PARTY_LABELS[data.report])}</th>
              {columns.map((key) => <th key={key} className="p-2 text-start">{label(key)}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 ? (
              <tr><td colSpan={columns.length + 2} className={REPORT_EMPTY_CELL}>{t('لا توجد ديون مفتوحة')}</td></tr>
            ) : data.rows.map((row, index) => (
              <tr key={row.party_id} className={REPORT_ROW}>
                <td className="p-2 text-slate-400">{index + 1}</td>
                <td className="p-2">{row.name}{row.code ? <span className="ms-1 text-xs text-slate-400">· {row.code}</span> : null}</td>
                {columns.map((key) => (
                  <td key={key} className={key === 'balance' ? 'p-2 font-semibold' : 'p-2'}>{money(row[key])}</td>
                ))}
              </tr>
            ))}
            <tr className={REPORT_TOTAL_ROW}>
              <td className="p-2" colSpan={2}>{t('الإجمالي')}</td>
              {columns.map((key) => <td key={key} className="p-2">{money(data.totals[key])}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

function VehicleResult({ data }: { data: VehicleReport }) {
  return (
    <div className="space-y-4" data-testid="vehicle-result">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t('الرحلات المنتهية')} value={String(data.completed_trips)} />
        <Stat label={t('الإيرادات')} value={money(data.total_revenue)} />
        <Stat label={t('المصروفات')} value={money(data.total_expenses)} />
        <Stat label={t('الصافي')} value={money(data.net)} strong />
      </div>
      {data.asset ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4" data-testid="vehicle-asset">
          <Stat label={`${t('الأصل')} ${data.asset.number}`} value={money(data.asset.cost)} />
          <Stat label={`${t('مجمع الإهلاك حتى')} ${formatDate(data.to)}`} value={money(data.asset.accumulated_depreciation)} />
          <Stat label={t('القيمة الدفترية')} value={money(data.asset.book_value)} strong />
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AccountList title={t('الإيرادات حسب الحساب')} rows={data.revenue} empty={t('لا توجد إيرادات')} />
        <AccountList title={t('المصروفات حسب الحساب')} rows={data.expenses} empty={t('لا توجد مصروفات')} />
      </div>
      <div className={REPORT_WRAP}>
        <table className={REPORT_TABLE}>
          <thead className={REPORT_HEAD}>
            <tr>
              <th className="p-2 text-start">{t('رقم الرحلة')}</th>
              <th className="p-2 text-start">{t('تاريخ الانتهاء')}</th>
              <th className="p-2 text-start">{t('الإيراد')}</th>
              <th className="p-2 text-start">{t('المصروفات')}</th>
              <th className="p-2 text-start">{t('الصافي')}</th>
            </tr>
          </thead>
          <tbody>
            {data.trips.length === 0 ? (
              <tr><td colSpan={5} className={REPORT_EMPTY_CELL}>{t('لا توجد رحلات عليها حركة في الفترة')}</td></tr>
            ) : data.trips.map((trip) => (
              <tr key={trip.trip_number} className={REPORT_ROW}>
                <td className="p-2 font-mono">{trip.trip_number}</td>
                <td className="p-2" dir="ltr">{formatDate(trip.completed_at)}</td>
                <td className="p-2">{money(trip.revenue)}</td>
                <td className="p-2">{money(trip.expenses)}</td>
                <td className="p-2 font-semibold">{money(trip.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Stat({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className={strong ? 'rounded-xl border border-navy-100 bg-navy-50 p-3 sm:p-4' : 'rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4'}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={strong ? 'mt-1 text-base font-bold text-navy-900 sm:text-lg' : 'mt-1 text-base font-semibold text-slate-800 sm:text-lg'}>{value}</p>
    </div>
  )
}

function AccountList({ title, rows, empty }: { title: string; rows: { code: string; name: string; amount: string }[]; empty: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <p className="border-b border-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">{title}</p>
      {rows.length === 0 ? <p className="p-4 text-center text-sm text-slate-400">{empty}</p> : (
        <ul className="divide-y divide-slate-100 text-sm">
          {rows.map((row) => (
            <li key={row.code} className="flex justify-between px-4 py-2">
              <span>{row.name} <span className="text-xs text-slate-400">· {row.code}</span></span>
              {money(row.amount)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
