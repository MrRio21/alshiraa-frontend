import { DateInput } from '@/components/ui/date-input'
import { useMemo, useState } from 'react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useTransportTripHistory } from '../../hooks/useTransportTrips'
import { TRANSPORT_TRIP_STATUS_FILTER_OPTIONS } from '../../constants/transportTrip.constants'
import { TransportTripHistoryGroup, TransportTripHistoryHeader } from './TransportTripHistoryGroup'
import { TransportTripsListPageLegacy } from './TransportTripsListPage.legacy'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '../shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '../shared/TransportListFilters'
import { historyGroupFromRow } from '../../utils/transportTripHistory.helpers'
import type {
  TransportTripHistoryParams,
  TransportTripHistoryTab,
  TransportTripStatus,
} from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

/**
 * تبديل سريع بين الواجهة الجديدة والنسخة السابقة.
 * false → رجوع فوري للنسخة القديمة بدون git revert.
 */
export const USE_TRIPS_HISTORY_SITE_UI = true

type HistoryTab = TransportTripHistoryTab
type HistorySortBy = NonNullable<TransportTripHistoryParams['sort_by']>

const HISTORY_TABS: { value: HistoryTab; label: string }[] = [
  { value: 'active', label: 'الجارية' },
  { value: 'completed', label: 'المكتملة' },
]

const ACTIVE_STATUS_FILTER_OPTIONS = TRANSPORT_TRIP_STATUS_FILTER_OPTIONS.filter(
  (option) => option.value !== 'completed'
)

/** Sorts the API supports per transaction (latest trip, last activity, number). */
const SORT_PRESETS: { value: string; label: string; sortBy: HistorySortBy; sortDir: 'asc' | 'desc' }[] = [
  { value: 'created_at:desc', label: 'الأحدث أولًا', sortBy: 'created_at', sortDir: 'desc' },
  { value: 'created_at:asc', label: 'الأقدم أولًا', sortBy: 'created_at', sortDir: 'asc' },
  { value: 'updated_at:desc', label: 'آخر تحديث', sortBy: 'updated_at', sortDir: 'desc' },
  { value: 'transaction_number:asc', label: 'رقم المعاملة · تصاعدي', sortBy: 'transaction_number', sortDir: 'asc' },
  { value: 'transaction_number:desc', label: 'رقم المعاملة · تنازلي', sortBy: 'transaction_number', sortDir: 'desc' },
]

export function TransportTripsListPage() {
  if (!USE_TRIPS_HISTORY_SITE_UI) {
    return <TransportTripsListPageLegacy />
  }
  return <TransportTripsListPageSite />
}

function TransportTripsListPageSite() {
  const [tab, setTab] = useState<HistoryTab>('active')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [sortBy, setSortBy] = useState<HistorySortBy>('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [createdFrom, setCreatedFrom] = useState('')
  const [createdTo, setCreatedTo] = useState('')
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({})

  // One request: the API pages by transaction and decides the tab (a
  // shipment is "completed" only when every trip, order and POD is done).
  const historyParams: TransportTripHistoryParams = {
    tab,
    page,
    per_page: 20,
    search: search || undefined,
    client_id: clientId ?? undefined,
    created_from: createdFrom || undefined,
    created_to: createdTo || undefined,
    status: tab === 'active' ? ((status || undefined) as TransportTripStatus | undefined) : undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
  }

  const { data, isLoading, error } = useTransportTripHistory(historyParams)
  const groups = useMemo(() => getPaginatedItems(data).map(historyGroupFromRow), [data])
  const counts = data?.counts

  const listLoading = isLoading
  const sortValue = `${sortBy}:${sortDir}`
  const defaultSort = sortBy === 'created_at' && sortDir === 'desc'
  const statusLabel = ACTIVE_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const sortLabel = SORT_PRESETS.find((preset) => preset.value === sortValue)?.label
  const activeFilterChips = [
    !defaultSort && sortLabel ? { key: 'sort', label: sortLabel } : null,
    createdFrom ? { key: 'createdFrom', label: `${t('من')} ${createdFrom}` } : null,
    createdTo ? { key: 'createdTo', label: `${t('إلى')} ${createdTo}` } : null,
    clientId ? { key: 'clientId', label: t('عميل محدد') } : null,
    status && statusLabel ? { key: 'status', label: statusLabel } : null,
  ].filter((chip): chip is { key: string; label: string } => Boolean(chip))

  function clearFilter(key: string) {
    if (key === 'sort') {
      setSortBy('created_at')
      setSortDir('desc')
    } else if (key === 'createdFrom') {
      setCreatedFrom('')
    } else if (key === 'createdTo') {
      setCreatedTo('')
    } else if (key === 'clientId') {
      setClientId(null)
    } else if (key === 'status') {
      setStatus('')
    }
    setPage(1)
  }

  function resetFilters() {
    setStatus('')
    setClientId(null)
    setSortBy('created_at')
    setSortDir('desc')
    setCreatedFrom('')
    setCreatedTo('')
    setPage(1)
  }

  function switchTab(next: HistoryTab) {
    setTab(next)
    setPage(1)
    setExpandedKeys({})
    if (next === 'completed') setStatus('')
  }

  if (error) {
    return (
      <div className="px-1 py-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <TransportListPageLayout>
      <div className="min-w-0">
        <h1 className="text-lg font-bold leading-tight text-slate-900">{t('سجل الرحلات')}</h1>
        <p className="mt-0.5 hidden text-[12.5px] text-slate-500 sm:block">{t('متابعة سجل تنفيذ النقل حسب المعاملة')}</p>
      </div>

      <div className="inline-flex max-w-full rounded-xl border border-slate-200 bg-slate-100/80 p-1">
        {HISTORY_TABS.map((option) => {
          const active = tab === option.value
          // Both tab counts come from the server, so they stay right on every page.
          const count = !listLoading && counts ? counts[option.value] : undefined
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => switchTab(option.value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors',
                active
                  ? option.value === 'completed'
                    ? 'bg-emerald-100 text-emerald-800 shadow-sm'
                    : 'bg-white text-sky-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              )}
            >
              {t(option.label)}
              {typeof count === 'number' ? (
                <span
                  className={cn(
                    'rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
                    active
                      ? option.value === 'completed'
                        ? 'bg-emerald-200/70 text-emerald-900'
                        : 'bg-sky-100 text-sky-800'
                      : 'bg-slate-200/80 text-slate-600'
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('بحث برقم المعاملة أو البوليصة أو رقم الرحلة...')}
        chips={activeFilterChips}
        onClearChip={clearFilter}
        onReset={resetFilters}
        panelId="trip-history-filters-panel"
      >
        <TransportFilterField label={t('الترتيب')} className="col-span-2 sm:col-span-1">
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[148px]')}
            value={SORT_PRESETS.some((preset) => preset.value === sortValue) ? sortValue : 'created_at:desc'}
            onChange={(event) => {
              const preset = SORT_PRESETS.find((item) => item.value === event.target.value)
              if (!preset) return
              setSortBy(preset.sortBy)
              setSortDir(preset.sortDir)
            }}
            aria-label={t('الترتيب')}
          >
            {SORT_PRESETS.map((preset) => (
              <option key={preset.value} value={preset.value}>
                {t(preset.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>

        <TransportFilterField label={t('من تاريخ')}>
          <DateInput
            type="date"
            title={t('من تاريخ')}
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[138px]')}
            value={createdFrom}
            onChange={(event) => {
              setCreatedFrom(event.target.value)
              setPage(1)
            }}
          />
        </TransportFilterField>
        <TransportFilterField label={t('إلى تاريخ')}>
          <DateInput
            type="date"
            title={t('إلى تاريخ')}
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[138px]')}
            value={createdTo}
            onChange={(event) => {
              setCreatedTo(event.target.value)
              setPage(1)
            }}
          />
        </TransportFilterField>

        <TransportFilterField label={t('العميل')} className="col-span-2 sm:col-span-1">
          <div className="lg:w-[160px]">
            <ClientSelect
              activity="transport"
              value={clientId}
              onChange={(id) => {
                setClientId(id)
                setPage(1)
              }}
              allowEmpty
              emptyLabel={t('كل العملاء')}
              className={TRANSPORT_FILTER_CONTROL}
            />
          </div>
        </TransportFilterField>

        {tab === 'active' ? (
          <TransportFilterField label={t('الحالة')} className="col-span-2 sm:col-span-1">
            <select
              className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[128px]')}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value)
                setPage(1)
              }}
              aria-label={t('الحالات')}
            >
              {ACTIVE_STATUS_FILTER_OPTIONS.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {t(filter.label)}
                </option>
              ))}
            </select>
          </TransportFilterField>
        ) : null}
      </TransportListFilters>

      <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-100/80">
        {listLoading ? (
          <HistorySkeleton />
        ) : groups.length === 0 ? (
          <HistoryEmptyState tab={tab} />
        ) : (
          <div>
            <TransportTripHistoryHeader />
            {groups.map((group) => (
              <TransportTripHistoryGroup
                key={group.key}
                group={group}
                expanded={Boolean(expandedKeys[group.key])}
                onToggle={() =>
                  setExpandedKeys((current) => ({
                    ...current,
                    [group.key]: !current[group.key],
                  }))
                }
              />
            ))}
          </div>
        )}
        {!listLoading && groups.length > 0 ? (
          <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
        ) : null}
      </div>
    </TransportListPageLayout>
  )
}

function HistoryEmptyState({ tab }: { tab: HistoryTab }) {
  return (
    <div className="px-4 py-14 text-center">
      <p className="text-sm font-semibold text-slate-700">
        {tab === 'completed' ? t('لا توجد شحنات مكتملة') : t('لا يوجد سجل رحلات')}
      </p>
      <p className="mt-1 text-[13px] text-slate-500">
        {tab === 'completed'
          ? t('لم تُسجَّل معاملات مكتملة بالكامل مطابقة لخيارات البحث الحالية')
          : t('لم تُسجَّل رحلات مطابقة لخيارات البحث الحالية')}
      </p>
    </div>
  )
}

function HistorySkeleton() {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: 7 }).map((_, index) => (
        <div key={index} className="flex h-14 items-center gap-3 px-3">
          <div className="h-7 w-7 animate-pulse rounded-md bg-slate-100" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-24 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-16 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="hidden h-5 w-20 animate-pulse rounded bg-slate-100 sm:block" />
          <div className="ms-auto h-5 w-14 animate-pulse rounded-full bg-slate-100" />
        </div>
      ))}
    </div>
  )
}
