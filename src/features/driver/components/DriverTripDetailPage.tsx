import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  Container,
  ExternalLink,
  Hourglass,
  Loader2,
  MapPin,
  Phone,
  Truck,
} from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { formatBusinessDateTime } from '@/lib/businessTime'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { useI18nLanguage, t } from '@/i18n/t'
import { useAdvanceDriverTrip, useDriverTrip } from '../hooks/useDriverTrips'
import { DriverTripAttachments } from './DriverTripAttachments'
import { destinationName, mapsUrl, placeName } from '../utils/driverTrip.helpers'
import type { DriverTrip, DriverTripPlace, DriverTripStep } from '../types/driverTrip.type'

/** One trip for the driver: where to go, what to carry, and the steps to confirm. */
export function DriverTripDetailPage() {
  const { id } = useParams()
  const tripId = Number(id)
  const { data: trip, isLoading, error } = useDriverTrip(tripId)

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-navy-400" />
      </div>
    )
  }

  if (error || !trip) {
    return (
      <div className="mx-auto max-w-xl p-8 text-center text-red-600">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        {error && <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>}
        <BackLink />
      </div>
    )
  }

  return (
    <div dir="rtl" className="mx-auto max-w-3xl space-y-4 animate-slide-up">
      <BackLink />

      <header className="rounded-xl bg-navy-700 p-5 text-white">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div dir="ltr" className="text-start font-mono text-lg font-semibold">
              {trip.trip_number}
            </div>
            <div className="mt-1 text-sm text-navy-200">
              {trip.leg_type_label}
              {trip.order?.client_name ? ` · ${trip.order.client_name}` : ''}
            </div>
          </div>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-inset ring-white/20">
            {trip.status_label}
          </span>
        </div>
        {(trip.vehicle_plate || trip.trailer_plate) && (
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-navy-100">
            {trip.vehicle_plate && (
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4" />
                <span dir="ltr" className="font-mono">{trip.vehicle_plate}</span>
              </span>
            )}
            {trip.trailer_plate && (
              <span className="inline-flex items-center gap-1.5">
                {t('المقطورة')}
                <span dir="ltr" className="font-mono">{trip.trailer_plate}</span>
              </span>
            )}
          </div>
        )}
      </header>

      <NextStepCard trip={trip} />

      <div className="grid gap-4 md:grid-cols-2">
        <PlaceCard title={t('الاستلام')} place={trip.pickup} when={trip.planned_pickup_at} />
        <PlaceCard
          title={t('التسليم')}
          place={trip.delivery}
          nameOverride={destinationName(trip)}
          when={trip.planned_delivery_at}
          showReceiver={trip.destination_type === 'customer'}
        />
      </div>

      {(trip.containers?.length ?? 0) > 0 && (
        <section className="rounded-xl bg-white p-4 ring-1 ring-navy-100">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-navy-900">
            <Container className="h-4 w-4 text-navy-500" />
            {t('الحاويات')}
          </h2>
          <ul className="divide-y divide-navy-50">
            {trip.containers!.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span dir="ltr" className="font-mono font-semibold text-navy-900">{c.container_number}</span>
                <span className="text-xs text-brand-steel">
                  {[c.container_size ? `${t('مقاس')} ${c.container_size}` : null, c.container_type]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                  {c.seal_number && (
                    <>
                      {' · '}
                      {t('الختم')} <span dir="ltr" className="font-mono">{c.seal_number}</span>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DriverTripAttachments trip={trip} />

      <StepsTimeline steps={trip.steps ?? []} />
    </div>
  )
}

function BackLink() {
  return (
    <Link
      to="/driver/trips"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900"
    >
      <ArrowRight className="h-4 w-4 ltr:rotate-180" />
      {t('رحلاتي')}
    </Link>
  )
}

function NextStepCard({ trip }: { trip: DriverTrip }) {
  const [notes, setNotes] = useState('')
  const { mutate: advance, isPending } = useAdvanceDriverTrip()
  const current = trip.steps?.find((step) => step.current)

  if (!current) {
    return (
      <section className="flex items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-navy-100">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-green/10 text-brand-green">
          <Check className="h-5 w-5" />
        </span>
        <div>
          <p className="font-semibold text-navy-900">
            {trip.status === 'cancelled' ? t('أُلغيت هذه الرحلة') : t('اكتملت كل خطوات الرحلة')}
          </p>
          {trip.completed_at && (
            <p className="font-mono text-xs text-brand-steel">{formatBusinessDateTime(trip.completed_at)}</p>
          )}
        </div>
      </section>
    )
  }

  if (current.office_only) {
    return (
      <section className="flex items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-navy-100">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5A623]/15 text-[#B7791F]">
          <Hourglass className="h-5 w-5" />
        </span>
        <div>
          <p className="font-semibold text-navy-900">{t('بانتظار إغلاق الرحلة من المكتب')}</p>
          <p className="text-sm text-brand-steel">{t('أنهيت خطواتك على هذه الرحلة. المكتب يراجعها ويغلقها.')}</p>
        </div>
      </section>
    )
  }

  return (
    <Can permission="driver-trips.advance">
      <section className="rounded-xl bg-white p-4 ring-2 ring-navy-700">
        <p className="text-xs font-semibold text-brand-steel">{t('الخطوة التالية')}</p>
        <p className="mt-1 text-lg font-bold text-navy-900">{current.name}</p>
        {current.description && <p className="mt-1 text-sm text-brand-steel">{current.description}</p>}
        <label htmlFor="driver-step-notes" className="mt-3 block text-xs font-medium text-navy-700">
          {t('ملاحظة (اختياري)')}
        </label>
        <textarea
          id="driver-step-notes"
          className="input mt-1 w-full min-h-[60px]"
          value={notes}
          maxLength={1000}
          onChange={(event) => setNotes(event.target.value)}
          placeholder={t('مثال: تأخير في الميناء')}
        />
        <Button
          type="button"
          className="mt-3 h-12 w-full text-base"
          disabled={isPending}
          onClick={() =>
            advance(
              { id: trip.id, stepId: current.id, notes },
              { onSuccess: () => setNotes('') }
            )
          }
        >
          {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
          {t('تأكيد')}: {current.name}
        </Button>
      </section>
    </Can>
  )
}

function PlaceCard({
  title,
  place,
  nameOverride,
  when,
  showReceiver,
}: {
  title: string
  place: DriverTripPlace | null
  nameOverride?: string | null
  when: string | null
  showReceiver?: boolean
}) {
  const language = useI18nLanguage()
  const name = nameOverride ?? placeName(place, language)
  const url = mapsUrl(place)

  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-navy-100">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
        <MapPin className="h-4 w-4 text-navy-500" />
        {title}
      </h2>
      <p className="mt-2 font-medium text-navy-900">{name ?? '—'}</p>
      {place?.location?.address && <p className="mt-0.5 text-sm text-brand-steel">{place.location.address}</p>}
      {place?.location?.instructions && (
        <p className="mt-2 rounded-md bg-[#F5A623]/10 px-2.5 py-1.5 text-xs text-navy-800">
          {place.location.instructions}
        </p>
      )}
      {when && <p className="mt-2 font-mono text-xs text-brand-steel">{formatBusinessDateTime(when, language)}</p>}
      {showReceiver && place?.receiver_name && (
        <p className="mt-2 text-sm text-navy-800">
          {t('المستلم:')} {place.receiver_name}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-navy-700 ring-1 ring-navy-100 hover:bg-navy-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t('فتح الخريطة')}
          </a>
        )}
        {showReceiver && isDialable(place?.receiver_phone) && (
          <a
            href={`tel:${place!.receiver_phone}`}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-navy-700 ring-1 ring-navy-100 hover:bg-navy-50"
          >
            <Phone className="h-3.5 w-3.5" />
            <span dir="ltr" className="font-mono">{place!.receiver_phone}</span>
          </a>
        )}
      </div>
    </section>
  )
}

/** A real phone number, not a placeholder like "0". */
function isDialable(phone: string | null | undefined): boolean {
  return (phone ?? '').replace(/\D/g, '').length >= 6
}

function StepsTimeline({ steps }: { steps: DriverTripStep[] }) {
  const language = useI18nLanguage()

  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-navy-100">
      <h2 className="mb-4 text-sm font-semibold text-navy-900">{t('خطوات الرحلة')}</h2>
      <ol>
        {steps.map((step, index) => (
          <li key={step.id} className="relative flex gap-3 pb-5 last:pb-0">
            {index < steps.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  'absolute start-[13px] top-7 h-[calc(100%-1.5rem)] w-0.5',
                  step.done ? 'bg-brand-green/50' : 'bg-navy-100'
                )}
              />
            )}
            <span
              className={cn(
                'relative z-[1] inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                step.done
                  ? 'bg-brand-green text-white'
                  : step.current
                    ? 'bg-brand-red text-white ring-4 ring-brand-red/15'
                    : 'bg-navy-50 text-navy-400 ring-1 ring-inset ring-navy-100'
              )}
            >
              {step.done ? <Check className="h-4 w-4" /> : <span className="font-mono">{index + 1}</span>}
            </span>
            <div className="min-w-0 pt-0.5">
              <p
                className={cn(
                  'text-sm font-semibold',
                  step.done || step.current ? 'text-navy-900' : 'text-navy-400'
                )}
              >
                {step.name}
              </p>
              {step.done_at && (
                <p className="font-mono text-xs text-brand-steel">{formatBusinessDateTime(step.done_at, language)}</p>
              )}
              {step.notes && <p className="mt-1 text-xs text-navy-700">{step.notes}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
