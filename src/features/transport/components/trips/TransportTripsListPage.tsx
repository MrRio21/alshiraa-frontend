import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Can } from '@/components/shared/Can'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { shipmentService } from '@/features/shipments/api/shipmentService'
import { useTransportTrips } from '../../hooks/useTransportTrips'
import {
  TRANSPORT_TRIP_SORT_OPTIONS,
  TRANSPORT_TRIP_STATUS_FILTER_OPTIONS,
} from '../../constants/transportTrip.constants'
import { TransportTripHistoryGroup } from './TransportTripHistoryGroup'
import { TransportTripsListPageLegacy } from './TransportTripsListPage.legacy'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '../shared/TransportTablePaginationFooter'
import {
  groupTripsByTransaction,
  isHistoryGroupDeliverySettled,
  normalizeHistoryCargoFormToken,
  normalizeHistoryModeToken,
  tripNeedsDeliveryProofAttention,
  uniqueTripsById,
  type TripHistoryGroup,
} from '../../utils/transportTripHistory.helpers'
import type {
  TransportTrip,
  TransportTripListParams,
  TransportTripStatus,
} from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

/**
 * تبديل سريع بين الواجهة الجديدة والنسخة السابقة.
 * false → رجوع فوري للنسخة القديمة بدون git revert.
 */
export const USE_TRIPS_HISTORY_SITE_UI = true

type HistoryTab = 'active' | 'completed'

const HISTORY_TABS: { value: HistoryTab; label: string }[] = [
  { value: 'active', label: 'الجارية' },
  { value: 'completed', label: 'المكتملة' },
]

const ACTIVE_STATUS_FILTER_OPTIONS = TRANSPORT_TRIP_STATUS_FILTER_OPTIONS.filter(
  (option) => option.value !== 'completed'
)

const FILTER_CONTROL =
  'h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-[13px] text-slate-700 shadow-none focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-300'
const SEARCH_CONTROL =
  'h-9 w-full rounded-lg border border-slate-200 bg-white py-0 pl-2.5 pr-9 text-[13px] text-slate-800 shadow-none placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-300'

/** Chevron first (RTL start), then registry columns. */
const PARENT_HEADER_GRID =
  'hidden lg:grid lg:grid-cols-[1.75rem_minmax(10rem,1.25fr)_minmax(6.5rem,0.8fr)_minmax(6rem,0.75fr)_minmax(7.5rem,1fr)_minmax(4.5rem,0.55fr)_minmax(8rem,1fr)_minmax(5rem,0.6fr)] lg:items-center lg:gap-x-3'

const SORT_PRESETS = [
  { value: 'created_at:desc', label: 'الأحدث أولًا', sortBy: 'created_at', sortDir: 'desc' as const },
  { value: 'created_at:asc', label: 'الأقدم أولًا', sortBy: 'created_at', sortDir: 'asc' as const },
  ...TRANSPORT_TRIP_SORT_OPTIONS.filter((option) => option.value !== 'created_at').flatMap(
    (option) => [
      {
        value: `${option.value}:desc`,
        label: `${t(option.label)} · تنازلي`,
        sortBy: option.value,
        sortDir: 'desc' as const,
      },
      {
        value: `${option.value}:asc`,
        label: `${t(option.label)} · تصاعدي`,
        sortBy: option.value,
        sortDir: 'asc' as const,
      },
    ]
  ),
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
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [createdFrom, setCreatedFrom] = useState('')
  const [createdTo, setCreatedTo] = useState('')
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({})

  const sharedFilters = {
    search: search || undefined,
    client_id: clientId ?? undefined,
    created_from: createdFrom || undefined,
    created_to: createdTo || undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
  }

  const listParams: TransportTripListParams = {
    page,
    per_page: 20,
    ...sharedFilters,
    status:
      tab === 'completed'
        ? 'completed'
        : ((status || undefined) as TransportTripStatus | undefined),
  }

  /** Completed trips still missing POD — keep them visible on the active tab. */
  const pendingProofParams: TransportTripListParams = {
    page: 1,
    per_page: 100,
    ...sharedFilters,
    status: 'completed',
  }
  const fetchPendingProof = tab === 'active' && !status

  const { data, isLoading, error } = useTransportTrips(listParams)
  const pendingProofQuery = useTransportTrips(pendingProofParams, fetchPendingProof)

  const rawTrips = getPaginatedItems(data)
  const pendingProofTrips = useMemo(
    () => getPaginatedItems(pendingProofQuery.data).filter(tripNeedsDeliveryProofAttention),
    [pendingProofQuery.data]
  )

  const trips = useMemo(() => {
    if (tab === 'completed') return rawTrips
    const activeTrips = excludeCompletedTrips(rawTrips, status)
    if (!fetchPendingProof || pendingProofTrips.length === 0) return activeTrips
    return uniqueTripsById([...activeTrips, ...pendingProofTrips])
  }, [fetchPendingProof, pendingProofTrips, rawTrips, status, tab])

  const baseGroups = useMemo(() => groupTripsByTransaction(trips), [trips])
  const typeExtras = useHistoryShipmentTypeExtras(baseGroups)
  const groups = useMemo(() => {
    const enriched = enrichHistoryGroupsWithShipmentType(baseGroups, typeExtras)
    if (tab !== 'completed') return enriched
    return enriched.filter(isHistoryGroupDeliverySettled)
  }, [baseGroups, tab, typeExtras])

  const listLoading = isLoading || (fetchPendingProof && pendingProofQuery.isLoading)
  const sortValue = `${sortBy}:${sortDir}`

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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold leading-tight text-slate-900">{t('سجل الرحلات')}</h1>
          <p className="mt-0.5 text-[12.5px] text-slate-500">{t('متابعة سجل تنفيذ النقل حسب المعاملة')}</p>
        </div>
        <Can permission="transport-trips.store">
          <Link to="/transport/trips/create" className="btn-primary btn-sm shrink-0">
            
            {t('إنشاء رحلة للشحن')} 
          </Link>
        </Can>
      </div>

      <div className="inline-flex max-w-full flex-wrap rounded-xl border border-slate-200 bg-slate-100/80 p-1">
        {HISTORY_TABS.map((option) => {
          const active = tab === option.value
          const count = active && !listLoading ? groups.length : undefined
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

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
        <select
          className={cn(FILTER_CONTROL, 'w-full min-w-0 sm:w-[132px]')}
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

        <input
          type="date"
          title={t('من تاريخ')}
          className={cn(FILTER_CONTROL, 'w-full min-w-0 sm:w-[138px]')}
          value={createdFrom}
          onChange={(event) => {
            setCreatedFrom(event.target.value)
            setPage(1)
          }}
        />
        <input
          type="date"
          title={t('إلى تاريخ')}
          className={cn(FILTER_CONTROL, 'w-full min-w-0 sm:w-[138px]')}
          value={createdTo}
          onChange={(event) => {
            setCreatedTo(event.target.value)
            setPage(1)
          }}
        />

        <div className="w-full min-w-0 sm:w-[160px]">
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

        {tab === 'active' ? (
          <select
            className={cn(FILTER_CONTROL, 'w-full min-w-0 sm:w-[128px]')}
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
        ) : null}

        <div className="relative w-full min-w-0 flex-1 sm:min-w-[240px] sm:basis-[260px]">
          <Search className="pointer-events-none absolute end-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            className={SEARCH_CONTROL}
            placeholder={t('بحث برقم المعاملة أو البوليصة أو رقم الرحلة...')}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-100/80">
        {listLoading ? (
          <HistorySkeleton />
        ) : groups.length === 0 ? (
          <HistoryEmptyState tab={tab} />
        ) : (
          <div>
            <div
              className={cn(
                PARENT_HEADER_GRID,
                'border-b border-slate-200 bg-slate-50/90 px-3 py-2.5 text-[11px] font-semibold tracking-wide text-slate-500'
              )}
            >
              <span />
              <span>{t('المعاملة / العميل')}</span>
              <span>{t('نوع النقل')}</span>
              <span>{t('رقم البوليصة')}</span>
              <span>{t('المسار')}</span>
              <span>{t('الوحدات')}</span>
              <span>{t('تقدم النقل')}</span>
              <span>{t('الحالة')}</span>
            </div>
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

function excludeCompletedTrips(trips: TransportTrip[], statusFilter: string): TransportTrip[] {
  if (statusFilter) return trips
  return trips.filter((trip) => trip.status !== 'completed')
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

/** Presentation-only: fill missing shipment_mode / cargo_form for type badges. */
function useHistoryShipmentTypeExtras(
  groups: TripHistoryGroup[]
): Map<number, { mode: string | null; form: string | null }> {
  const missingIds = useMemo(
    () =>
      Array.from(
        new Set(
          groups
            .filter((group) => group.shipmentId && !group.shipmentMode && !group.cargoForm)
            .map((group) => group.shipmentId as number)
        )
      ),
    [groups]
  )

  const results = useQueries({
    queries: missingIds.map((shipmentId) => ({
      queryKey: ['transport-trips-history', 'shipment-type', shipmentId] as const,
      queryFn: async () => {
        const shipment = await shipmentService.getById(shipmentId, {
          skipGlobalErrorHandler: true,
        })
        return {
          mode: normalizeHistoryModeToken(shipment.shipment_mode),
          form: normalizeHistoryCargoFormToken(shipment.cargo_form),
        }
      },
      staleTime: 60_000,
      retry: false,
    })),
  })

  return useMemo(() => {
    const map = new Map<number, { mode: string | null; form: string | null }>()
    missingIds.forEach((id, index) => {
      const fields = results[index]?.data
      if (fields) map.set(id, fields)
    })
    return map
  }, [missingIds, results])
}

function enrichHistoryGroupsWithShipmentType(
  groups: TripHistoryGroup[],
  extras: Map<number, { mode: string | null; form: string | null }>
): TripHistoryGroup[] {
  if (extras.size === 0) return groups
  return groups.map((group) => {
    if (!group.shipmentId || group.shipmentMode || group.cargoForm) return group
    const extra = extras.get(group.shipmentId)
    if (!extra || (!extra.mode && !extra.form)) return group
    return {
      ...group,
      shipmentMode: group.shipmentMode || extra.mode,
      cargoForm: group.cargoForm || extra.form,
      seaContainer:
        group.seaContainer ||
        (extra.mode === 'sea' && extra.form === 'container') ||
        extra.form === 'container',
    }
  })
}
