import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CalendarClock, Container, MapPin, Route, Truck } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { formatBusinessDateTime } from '@/lib/businessTime'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { useI18nLanguage, t } from '@/i18n/t'
import { useDriverTrips } from '../hooks/useDriverTrips'
import { DriverAlertsCard } from './DriverAlertsCard'
import { destinationName, placeName, progressPercent } from '../utils/driverTrip.helpers'
import type { DriverTrip, DriverTripScope } from '../types/driverTrip.type'

/** "My trips": the driver's open trips, and finished ones under history. */
export function DriverTripsPage() {
  const [scope, setScope] = useState<DriverTripScope>('active')
  const [page, setPage] = useState(1)
  const { data, isLoading, error } = useDriverTrips(scope, page)
  const trips = getPaginatedItems(data)
  const total = getTotalCount(data)

  return (
    <TransportListPageLayout
      contentClassName="space-y-4"
      footer={
        !isLoading && trips.length > 0 ? (
          <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
        ) : null
      }
    >
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('رحلاتي')}</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          {scope === 'active'
            ? t('الرحلات المسندة إليك. افتح الرحلة وأكّد كل خطوة عند إنجازها.')
            : t('الرحلات المنتهية والملغاة.')}
        </p>
      </div>

      <DriverAlertsCard />

      <div role="tablist" className="inline-flex rounded-lg bg-white p-1 ring-1 ring-navy-100">
        {(['active', 'history'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={scope === value}
            onClick={() => {
              setScope(value)
              setPage(1)
            }}
            className={cn(
              'rounded-md px-4 py-1.5 text-sm font-semibold transition-colors',
              scope === value ? 'bg-navy-700 text-white' : 'text-navy-600 hover:bg-navy-50'
            )}
          >
            {value === 'active' ? t('الحالية') : t('السجل')}
            {scope === value && !isLoading && (
              <span className="ms-1.5 font-mono text-xs opacity-80">{total}</span>
            )}
          </button>
        ))}
      </div>

      {error ? (
        <div className="card p-6 text-center text-red-600">
          <p>{t('حدث خطأ في تحميل البيانات')}</p>
          <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
        </div>
      ) : isLoading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl bg-white ring-1 ring-navy-100" />
          ))}
        </div>
      ) : trips.length === 0 ? (
        <div className="rounded-xl bg-white px-4 py-14 text-center ring-1 ring-navy-100">
          <Route className="mx-auto h-9 w-9 text-navy-300" />
          <p className="mt-3 font-medium text-navy-900">
            {scope === 'active' ? t('لا توجد رحلات مسندة إليك الآن') : t('لا توجد رحلات منتهية بعد')}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {trips.map((trip) => (
            <DriverTripCard key={trip.id} trip={trip} />
          ))}
        </div>
      )}
    </TransportListPageLayout>
  )
}

function DriverTripCard({ trip }: { trip: DriverTrip }) {
  const language = useI18nLanguage()
  const percent = progressPercent(trip)
  const containers = trip.containers ?? []

  return (
    <Link
      to={`/driver/trips/${trip.id}`}
      className="group flex flex-col rounded-xl bg-white p-4 ring-1 ring-navy-100 transition-shadow hover:shadow-[0_12px_32px_-18px_rgba(11,30,68,0.35)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div dir="ltr" className="text-start font-mono text-sm font-semibold text-navy-900">
            {trip.trip_number}
          </div>
          <div className="mt-0.5 truncate text-xs text-brand-steel">
            {trip.leg_type_label}
            {trip.order?.client_name ? ` · ${trip.order.client_name}` : ''}
          </div>
        </div>
        <span
          className={cn(
            'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset',
            trip.status === 'completed'
              ? 'bg-[#2E9B6A]/10 text-[#22774F] ring-[#2E9B6A]/20'
              : trip.status === 'cancelled'
                ? 'bg-slate-100 text-brand-steel ring-slate-200'
                : 'bg-navy-50 text-navy-700 ring-navy-100'
          )}
        >
          {trip.status_label}
        </span>
      </div>

      <div className="mt-4 space-y-2 text-sm">
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
          <div className="min-w-0">
            <span className="text-brand-steel">{t('من')}</span>{' '}
            <span className="font-medium text-navy-900">{placeName(trip.pickup, language) ?? '—'}</span>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Truck className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
          <div className="min-w-0">
            <span className="text-brand-steel">{t('إلى')}</span>{' '}
            <span className="font-medium text-navy-900">{destinationName(trip, language) ?? '—'}</span>
          </div>
        </div>
        {containers.length > 0 && (
          <div className="flex items-start gap-2">
            <Container className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
            <span dir="ltr" className="font-mono text-xs text-navy-700">
              {containers.map((c) => c.container_number).join(' · ')}
            </span>
          </div>
        )}
        {trip.planned_start_at && (
          <div className="flex items-start gap-2">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
            <span className="font-mono text-xs text-navy-700">
              {formatBusinessDateTime(trip.planned_start_at, language)}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-navy-50 pt-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="truncate text-brand-steel">
            {trip.current_step?.office_only ? (
              <span className="font-semibold text-[#B7791F]">{t('بانتظار إغلاق الرحلة من المكتب')}</span>
            ) : trip.current_step ? (
              <>
                {t('الخطوة التالية:')}{' '}
                <span className="font-semibold text-navy-900">{trip.current_step.name}</span>
              </>
            ) : (
              t('لا توجد خطوات متبقية')
            )}
          </span>
          <span className="shrink-0 font-mono text-brand-steel">
            {trip.steps_done}/{trip.steps_total}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-navy-50">
          <div
            className={cn('h-full rounded-full', trip.is_closed ? 'bg-brand-green' : 'bg-navy-700')}
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="mt-3 flex items-center justify-end gap-1 text-xs font-semibold text-navy-700 group-hover:text-navy-900">
          {t('فتح الرحلة')}
          <ArrowLeft className="h-3.5 w-3.5 ltr:rotate-180" />
        </div>
      </div>
    </Link>
  )
}
