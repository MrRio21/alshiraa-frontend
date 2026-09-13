import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { Can } from '@/components/shared/Can'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useTransportTrips } from '../../hooks/useTransportTrips'
import {
  TRANSPORT_TRIP_SORT_OPTIONS,
  TRANSPORT_TRIP_STATUS_FILTER_OPTIONS,
} from '../../constants/transportTrip.constants'
import { TransportTripHistoryGroupLegacy } from './TransportTripHistoryGroup.legacy'
import {
  formatHistoryGroupsCount,
  groupTripsByTransaction,
} from '../../utils/transportTripHistory.helpers'
import type { TransportTripListParams, TransportTripStatus } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

const FILTER_CONTROL =
  'h-8 rounded border border-slate-200 bg-white px-2 text-[12px] text-slate-700 shadow-none focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-300'
const SEARCH_CONTROL =
  'h-8 w-full rounded border border-slate-200 bg-white py-0 pl-2 pr-7 text-[12px] font-medium text-slate-800 shadow-none placeholder:font-normal placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-300'

const PARENT_HEADER_GRID =
  'hidden lg:grid lg:grid-cols-[minmax(9.5rem,1.15fr)_minmax(6.25rem,0.7fr)_minmax(5.75rem,0.7fr)_minmax(7rem,0.95fr)_minmax(4.25rem,0.5fr)_minmax(7.5rem,0.95fr)_minmax(4.25rem,0.5fr)_1.25rem] lg:items-center lg:gap-x-3'

/** Previous Trips History UI — restore via USE_TRIPS_HISTORY_SITE_UI = false */
export function TransportTripsListPageLegacy() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [createdFrom, setCreatedFrom] = useState('')
  const [createdTo, setCreatedTo] = useState('')
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({})

  const params: TransportTripListParams = {
    page,
    per_page: 20,
    search: search || undefined,
    status: (status || undefined) as TransportTripStatus | undefined,
    client_id: clientId ?? undefined,
    created_from: createdFrom || undefined,
    created_to: createdTo || undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
  }

  const { data, isLoading, error } = useTransportTrips(params)
  const trips = getPaginatedItems(data)
  const total = getTotalCount(data)
  const groups = useMemo(() => groupTripsByTransaction(trips), [trips])

  if (error) {
    return (
      <div className="px-1 py-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="animate-slide-up space-y-2 overflow-x-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <h1 className="text-base font-bold leading-tight text-slate-900">{t('سجل الرحلات')}</h1>
          <p className="text-[11px] leading-4 text-slate-500">{t('متابعة سجل تنفيذ النقل حسب المعاملة')}</p>
        </div>
        <Can permission="transport-trips.store">
          <Link
            to="/transport/trips/create"
            className="shrink-0 text-[11px] text-slate-400 hover:text-slate-600 hover:underline"
          >
            
            {t('إنشاء رحلة للشحن غير الحاويات')}
          </Link>
        </Can>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded border border-slate-200 bg-white px-2 py-1.5">
        <div className="relative min-w-[180px] max-w-md flex-1 basis-[200px]">
          <Search className="pointer-events-none absolute end-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            className={SEARCH_CONTROL}
            placeholder={t('بحث برقم المعاملة أو البوليصة أو الرحلة...')}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className={cn(FILTER_CONTROL, 'w-[120px]')}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_TRIP_STATUS_FILTER_OPTIONS.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {t(filter.label)}
            </option>
          ))}
        </select>
        <div className="w-[140px]">
          <ClientSelect
            value={clientId}
            onChange={(id) => {
              setClientId(id)
              setPage(1)
            }}
            allowEmpty
            emptyLabel={t('كل العملاء')}
            className={cn(FILTER_CONTROL, 'w-full')}
          />
        </div>
        <input
          type="date"
          title={t('من تاريخ')}
          className={cn(FILTER_CONTROL, 'w-[124px]')}
          value={createdFrom}
          onChange={(event) => {
            setCreatedFrom(event.target.value)
            setPage(1)
          }}
        />
        <input
          type="date"
          title={t('إلى تاريخ')}
          className={cn(FILTER_CONTROL, 'w-[124px]')}
          value={createdTo}
          onChange={(event) => {
            setCreatedTo(event.target.value)
            setPage(1)
          }}
        />
        <select
          className={cn(FILTER_CONTROL, 'w-[118px]')}
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
        >
          {TRANSPORT_TRIP_SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.label)}
            </option>
          ))}
        </select>
        <select
          className={cn(FILTER_CONTROL, 'w-[72px]')}
          value={sortDir}
          onChange={(event) => setSortDir(event.target.value as 'asc' | 'desc')}
        >
          <option value="desc">{t('تنازلي')}</option>
          <option value="asc">{t('تصاعدي')}</option>
        </select>
      </div>

      <div className="overflow-hidden rounded border border-slate-200 bg-white">
        {isLoading ? (
          <HistorySkeleton />
        ) : groups.length === 0 ? (
          <HistoryEmptyState />
        ) : (
          <div>
            <div
              className={cn(
                PARENT_HEADER_GRID,
                'border-b border-slate-200 bg-slate-50/90 px-3 py-1.5 text-[10px] font-medium text-slate-400'
              )}
            >
              <span>{t('المعاملة / العميل')}</span>
              <span>{t('نوع النقل')}</span>
              <span>{t('رقم البوليصة')}</span>
              <span>{t('المسار')}</span>
              <span>{t('الوحدات')}</span>
              <span>{t('تقدم النقل')}</span>
              <span>{t('الحالة')}</span>
              <span />
            </div>
            {groups.map((group) => (
              <TransportTripHistoryGroupLegacy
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

        {!isLoading && groups.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50/70 px-3 py-2">
            <div className="mb-1.5 text-[11px] text-slate-500">
              {formatHistoryGroupsCount(groups.length)}  {t('في هذه الصفحة')}
              {total > 0 ? ` · ${total} رحلة في النتائج` : null}
            </div>
            <Pagination meta={data?.meta} onPageChange={setPage} />
          </div>
        )}
      </div>
    </div>
  )
}

function HistoryEmptyState() {
  return (
    <div className="px-4 py-10 text-center">
      <p className="text-sm font-semibold text-slate-700">{t('لا يوجد سجل رحلات')}</p>
      <p className="mt-1 text-[12px] text-slate-500">{t('لم تُسجَّل رحلات مطابقة لخيارات البحث الحالية')}</p>
    </div>
  )
}

function HistorySkeleton() {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: 10 }).map((_, index) => (
        <div key={index} className="flex items-center justify-between gap-3 px-3 py-2">
          <div className="flex flex-1 items-center gap-3">
            <div className="space-y-1">
              <div className="h-3.5 w-20 animate-pulse rounded bg-slate-100" />
              <div className="h-2.5 w-16 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="hidden h-4 w-16 animate-pulse rounded bg-slate-100 sm:block" />
            <div className="hidden h-3 w-14 animate-pulse rounded bg-slate-100 md:block" />
            <div className="hidden h-3 w-24 animate-pulse rounded bg-slate-100 lg:block" />
          </div>
          <div className="h-3 w-12 animate-pulse rounded bg-slate-100" />
        </div>
      ))}
    </div>
  )
}
