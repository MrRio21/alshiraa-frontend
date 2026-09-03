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
import { TransportTripHistoryGroup } from './TransportTripHistoryGroup'
import {
  formatHistoryGroupsCount,
  groupTripsByTransaction,
} from '../../utils/transportTripHistory.helpers'
import type { TransportTripListParams, TransportTripStatus } from '../../types/transportTrip.type'

const FILTER_CONTROL =
  'h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 shadow-none focus:border-[#1B4F9C] focus:outline-none focus:ring-2 focus:ring-[#1B4F9C]/20'
const SEARCH_CONTROL =
  'h-9 w-full rounded-lg border border-slate-200 bg-white py-0 pl-2.5 pr-8 text-sm font-medium text-slate-800 shadow-none placeholder:font-normal placeholder:text-slate-400 focus:border-[#1B4F9C] focus:outline-none focus:ring-2 focus:ring-[#1B4F9C]/20'

export function TransportTripsListPage() {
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
        <p>حدث خطأ في تحميل البيانات</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="animate-slide-up space-y-3 overflow-x-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold leading-tight text-slate-900">سجل الرحلات</h1>
          <p className="mt-0.5 text-xs text-slate-500">متابعة سجل تنفيذ النقل حسب المعاملة</p>
        </div>
        <Can permission="transport-trips.store">
          <Link
            to="/transport/trips/create"
            className="text-[12px] font-medium text-slate-400 hover:text-slate-600 hover:underline"
          >
            إنشاء رحلة للشحن غير الحاويات
          </Link>
        </Can>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
        <div className="relative min-w-[200px] max-w-lg flex-1 basis-[220px]">
          <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            className={SEARCH_CONTROL}
            placeholder="بحث برقم المعاملة أو البوليصة أو الرحلة..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className={cn(FILTER_CONTROL, 'w-[136px]')}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_TRIP_STATUS_FILTER_OPTIONS.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>
        <div className="w-[156px]">
          <ClientSelect
            value={clientId}
            onChange={(id) => {
              setClientId(id)
              setPage(1)
            }}
            allowEmpty
            emptyLabel="كل العملاء"
            className={cn(FILTER_CONTROL, 'w-full')}
          />
        </div>
        <input
          type="date"
          title="من تاريخ"
          className={cn(FILTER_CONTROL, 'w-[132px]')}
          value={createdFrom}
          onChange={(event) => {
            setCreatedFrom(event.target.value)
            setPage(1)
          }}
        />
        <input
          type="date"
          title="إلى تاريخ"
          className={cn(FILTER_CONTROL, 'w-[132px]')}
          value={createdTo}
          onChange={(event) => {
            setCreatedTo(event.target.value)
            setPage(1)
          }}
        />
        <select
          className={cn(FILTER_CONTROL, 'w-[128px]')}
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
        >
          {TRANSPORT_TRIP_SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          className={cn(FILTER_CONTROL, 'w-[80px]')}
          value={sortDir}
          onChange={(event) => setSortDir(event.target.value as 'asc' | 'desc')}
        >
          <option value="desc">تنازلي</option>
          <option value="asc">تصاعدي</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {isLoading ? (
          <HistorySkeleton />
        ) : groups.length === 0 ? (
          <HistoryEmptyState />
        ) : (
          <div>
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

        {!isLoading && groups.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50/80 px-3 py-2.5">
            <div className="mb-2 text-[12px] text-slate-500">
              {formatHistoryGroupsCount(groups.length)} في هذه الصفحة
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
    <div className="px-4 py-12 text-center">
      <p className="font-semibold text-slate-700">لا يوجد سجل رحلات</p>
      <p className="mt-1 text-sm text-slate-500">لم تُسجَّل رحلات مطابقة لخيارات البحث الحالية</p>
    </div>
  )
}

function HistorySkeleton() {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="flex items-start justify-between gap-3 px-4 py-3.5">
          <div className="space-y-2">
            <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-48 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-16 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  )
}
