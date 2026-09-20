import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Can } from '@/components/shared/Can'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_EXPENSE_PERMISSIONS } from '../../constants/transportExpense.constants'
import { getMovementExecutionLabel } from '../../constants/transportMovement.constants'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { useTransportTrips } from '../../hooks/useTransportTrips'
import { isExternalMovement } from '../../utils/transportMovement.helpers'
import { TripFinanceExpensesList } from '../expenses/TripFinanceExpensesList'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface TransportOrderFinanceExpensesPanelProps {
  orderId: number
  currencyCode?: string | null
  enabled?: boolean
}

export function TransportOrderFinanceExpensesPanel({
  orderId,
  currencyCode,
  enabled = true,
}: TransportOrderFinanceExpensesPanelProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canViewTrips = hasPermission(TRANSPORT_TRIP_PERMISSIONS.index)
  const { data, isLoading, error } = useTransportTrips(
    {
      transport_order_id: orderId,
      per_page: 100,
      sort_by: 'created_at',
      sort_dir: 'asc',
    },
    enabled && canViewTrips && orderId > 0
  )
  const trips = getPaginatedItems(data)

  return (
    <Can
      permission={TRANSPORT_EXPENSE_PERMISSIONS.index}
      fallback={
        <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-5 text-sm text-slate-500">
          {t('ليست لديك صلاحية عرض مصروفات الرحلة.')}
        </section>
      }
    >
      <section
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]"
        data-testid="order-finance-expenses"
      >
        <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
          <h3 className="text-sm font-semibold text-slate-800">{t('مصروفات الرحلات')}</h3>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {t('مصروفات النقل الداخلي وتكلفة الناقل الخارجي لنفس الأمر.')}
          </p>
        </div>
        <div className="space-y-4 p-4">
          {!canViewTrips ? (
            <p className="text-sm text-slate-500">{t('ليست لديك صلاحية عرض رحلات الأمر.')}</p>
          ) : isLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
            </div>
          ) : error ? (
            <p className="text-sm text-amber-700">{t('تعذر تحميل الرحلات')}</p>
          ) : trips.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 px-3 py-8 text-center text-sm text-slate-500">
              {t('لا توجد رحلات لعرض مصروفاتها')}
            </p>
          ) : (
            trips.map((trip) => (
              <TripExpensesBlock key={trip.id} trip={trip} currencyCode={currencyCode} />
            ))
          )}
        </div>
      </section>
    </Can>
  )
}

function TripExpensesBlock({
  trip,
  currencyCode,
}: {
  trip: TransportTrip
  currencyCode?: string | null
}) {
  const modeLabel = getMovementExecutionLabel(
    trip.execution_mode ?? trip.execution_type,
    { legacyRented: trip.execution_type === 'rented' }
  )
  const tone = isExternalMovement(trip)
    ? 'border-amber-200 bg-amber-50/40'
    : 'border-emerald-200 bg-emerald-50/40'

  return (
    <div className={`rounded-xl border ${tone} p-3`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-800" dir="ltr">
            {trip.trip_number}
          </p>
          <p className="text-[11px] text-slate-500">{modeLabel}</p>
        </div>
        <Link
          to={`/transport/trips/${trip.id}`}
          className="text-xs font-medium text-navy-700 hover:underline"
        >
          {t('فتح الرحلة')}
        </Link>
      </div>
      <TripFinanceExpensesList
        tripId={trip.id}
        currencyCode={currencyCode ?? trip.currency_code}
        enabled
      />
    </div>
  )
}
