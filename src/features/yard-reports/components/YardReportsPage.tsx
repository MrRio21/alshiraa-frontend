import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FileSpreadsheet, Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { REPORT_WRAP } from '@/features/accounting/components/shared/reportStyles'
import { useYardContainerTypeOptions } from '@/features/yard-container-types/hooks/useYardContainerTypes'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { useYardFilter } from '@/features/yards/hooks/useCurrentYard'
import { CARGO_TYPE_LABELS, CONTAINER_LOAD_LABELS, type YardCargoType, type YardContainerLoad } from '@/features/yards/types/yardMap.type'
import { t } from '@/i18n/t'
import { getErrorMessage } from '@/lib/axios'
import { todayDateOnly } from '@/lib/businessTime'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { reportPermission, STAY_BUCKETS, STAY_LABELS, YARD_REPORT_KEYS, YARD_REPORT_LABELS } from '../constants'
import { useYardReport, useYardReportFile } from '../hooks/useYardReports'
import type { StayBucket, YardReportParams, YardReportResult } from '../types/yardReport.type'
import { ClientContainersTable, UnbilledTable } from './ClientsTable'
import { ContainersTable } from './ContainersTable'
import { MovementTable } from './MovementTable'

const CARGO_TYPES = Object.keys(CARGO_TYPE_LABELS) as YardCargoType[]
const LOADS = Object.keys(CONTAINER_LOAD_LABELS) as YardContainerLoad[]

/** The containers of the user's yards: one report per tab, each printed or exported as it is filtered. */
export function YardReportsPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const reports = YARD_REPORT_KEYS.filter((key) => hasPermission(reportPermission(key)))
  const [searchParams, setSearchParams] = useSearchParams()
  const report = reports.find((key) => key === searchParams.get('report')) ?? reports[0]

  const yard = useYardFilter()
  const { data: types = [] } = useYardContainerTypeOptions()
  const [clientId, setClientId] = useState<number | null>(null)
  const [cargo, setCargo] = useState<YardCargoType | 'all'>('container')
  const [typeId, setTypeId] = useState<number | null>(null)
  const [load, setLoad] = useState<YardContainerLoad | ''>('')
  const [stay, setStay] = useState<StayBucket | ''>('')
  const [from, setFrom] = useState(() => todayDateOnly(new Date(Date.now() - 29 * 86_400_000)))
  const [to, setTo] = useState(() => todayDateOnly())

  const byStay = report === 'containers-inside' || report === 'overstayed-containers'
  const byPeriod = report === 'gate-movement'
  const validPeriod = !byPeriod || Boolean(from && to && from <= to)
  const params: YardReportParams = {
    yard_id: yard.yardId ?? undefined,
    client_id: clientId ?? undefined,
    cargo_type: cargo,
    container_type_id: typeId ?? undefined,
    container_load: load || undefined,
    ...(byStay && stay ? { stay } : {}),
    ...(byPeriod ? { from, to } : {}),
  }

  const { data, isPending, isFetching, error } = useYardReport(report, params, !yard.isLoading && validPeriod)
  const file = useYardReportFile(report, params)
  const fileButton = (format: 'pdf' | 'excel', label: string, icon: ReactNode) => (
    <Button type="button" variant="outline" disabled={!data || !validPeriod || file.isPending} onClick={() => file.mutate(format)}>
      {file.isPending && file.variables === format ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {label}
    </Button>
  )

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('تقارير الحاويات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{t('ما في الساحات الآن، ولمن، وما دخل وما خرج')}</p>
        </div>
        <div className="flex gap-2">
          {fileButton('pdf', t('طباعة PDF'), <Printer className="h-4 w-4" />)}
          {fileButton('excel', t('تصدير Excel'), <FileSpreadsheet className="h-4 w-4" />)}
        </div>
      </div>

      <Tabs value={report} onValueChange={(key) => setSearchParams({ report: key }, { replace: true })}>
        <TabsList>
          {reports.map((key) => <TabsTrigger key={key} value={key}>{t(YARD_REPORT_LABELS[key])}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {yard.hasChoice && (
          <Filter label={t('الساحة')}>
            <YardSelect value={yard.yardId} onChange={yard.onChange} allowEmpty emptyLabel={t('كل الساحات')} />
          </Filter>
        )}
        <Filter label={t('العميل')}>
          <ClientSelect activity="yards" value={clientId} onChange={setClientId} allowEmpty emptyLabel={t('كل العملاء')} activeOnly={false} />
        </Filter>
        {byPeriod && (
          <>
            <Filter label={t('من تاريخ')}>
              <input type="date" className="input h-10" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
            </Filter>
            <Filter label={t('إلى تاريخ')}>
              <input type="date" className="input h-10" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
            </Filter>
          </>
        )}
        <Filter label={t('الحمولة')}>
          <select className="input" value={cargo} onChange={(event) => setCargo(event.target.value as typeof cargo)}>
            {CARGO_TYPES.map((value) => <option key={value} value={value}>{t(CARGO_TYPE_LABELS[value])}</option>)}
            <option value="all">{t('الكل')}</option>
          </select>
        </Filter>
        <Filter label={t('نوع الحاوية')}>
          <select className="input" value={typeId ?? ''} onChange={(event) => setTypeId(Number(event.target.value) || null)}>
            <option value="">{t('كل الأنواع')}</option>
            {types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
          </select>
        </Filter>
        <Filter label={t('ممتلئة / فارغة')}>
          <select className="input" value={load} onChange={(event) => setLoad(event.target.value as typeof load)}>
            <option value="">{t('الكل')}</option>
            {LOADS.map((value) => <option key={value} value={value}>{t(CONTAINER_LOAD_LABELS[value])}</option>)}
          </select>
        </Filter>
        {report === 'containers-inside' && (
          <Filter label={t('مدة البقاء')}>
            <select className="input" value={stay} onChange={(event) => setStay(event.target.value as typeof stay)}>
              <option value="">{t('الكل')}</option>
              {STAY_BUCKETS.map((value) => <option key={value} value={value}>{t(STAY_LABELS[value])}</option>)}
            </select>
          </Filter>
        )}
      </div>

      {!validPeriod ? <p className="text-sm text-red-500">{t('اختر فترة صحيحة (من / إلى)')}</p>
        : error ? <p className="text-sm text-red-500">{getErrorMessage(error)}</p>
        : isPending ? <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-slate-400" />
        : (
          <div className={cn('space-y-3 transition-opacity', isFetching && 'opacity-60')}>
            <ReportResult data={data} showYard={yard.spansYards} stay={stay} onStay={setStay} />
          </div>
        )}
    </div>
  )
}

function Filter({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="block text-xs font-medium text-slate-500">{label}</span>
      {children}
    </label>
  )
}

function ReportResult({ data, showYard, stay, onStay }: { data: YardReportResult; showYard: boolean; stay: StayBucket | ''; onStay: (stay: StayBucket | '') => void }) {
  switch (data.report) {
    case 'containers-inside':
      return (
        <>
          <p className="text-sm text-slate-600">
            {t('الإجمالي')}: <b>{data.totals.total}</b> · {t('ممتلئة')}: <b>{data.totals.full}</b> · {t('فارغة')}: <b>{data.totals.empty}</b>
            {data.totals.other > 0 && <> · {t('غير محدد')}: <b>{data.totals.other}</b></>} · {t('متأخرة')}: <b className={cn(data.totals.overdue > 0 && 'text-red-600')}>{data.totals.overdue}</b>
          </p>
          <div className={REPORT_WRAP}><ContainersTable rows={data.rows} showYard={showYard} /></div>
        </>
      )
    case 'overstayed-containers':
      return (
        <>
          <p className="text-sm text-slate-600">{t('ما تجاوز موعد خروجه أو مدته المتفق عليها، وما بقي أكثر من 30 يومًا')}</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {STAY_BUCKETS.map((bucket) => (
              <button
                key={bucket}
                type="button"
                aria-pressed={stay === bucket}
                onClick={() => onStay(stay === bucket ? '' : bucket)}
                className={cn('rounded-xl border bg-white p-3 text-start transition-colors', stay === bucket ? 'border-navy-700 ring-1 ring-navy-700' : 'border-slate-200 hover:border-slate-300')}
              >
                <span className="block text-xs text-slate-500">{t(STAY_LABELS[bucket])}</span>
                <span className="mt-1 block text-xl font-bold tabular-nums text-navy-700">{data.stays[bucket]}</span>
              </button>
            ))}
          </div>
          <div className={REPORT_WRAP}><ContainersTable rows={data.rows} showYard={showYard} /></div>
        </>
      )
    case 'client-containers':
      return <ClientContainersTable rows={data.rows} totals={data.totals} showYard={showYard} />
    case 'gate-movement':
      return <MovementTable rows={data.rows} totals={data.totals} />
    case 'unbilled-containers':
      return (
        <>
          <p className="text-sm text-slate-600">{t('المستحق حتى اليوم على ما هو داخل الساحة ولم تصدر فاتورته، بدون ضريبة القيمة المضافة')}</p>
          {data.totals.unpriced > 0 && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{t('{{count}} بدون سعر تخزين، وتخزينها غير محسوب في الإجمالي', { count: data.totals.unpriced })}</p>
          )}
          <UnbilledTable rows={data.rows} totals={data.totals} showYard={showYard} />
        </>
      )
  }
}
