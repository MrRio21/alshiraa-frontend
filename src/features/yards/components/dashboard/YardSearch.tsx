import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { ExitStateBadge } from '@/features/yard-entries/components/ExitStateBadge'
import { useYardEntries } from '@/features/yard-entries/hooks/useYardEntries'
import {
  ENTRY_STATUS_COLORS,
  ENTRY_STATUS_LABELS,
  getEntryCargoLabel,
  type YardEntry,
} from '@/features/yard-entries/types/yardEntry.type'
import { formatYardDateTime } from '@/features/yard-entries/utils/yardStay'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { t } from '@/i18n/t'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { cn } from '@/lib/utils'
import { MIN_YARD_SEARCH, YardSearchBox } from '../YardSearchBox'

/** Finds anything that is, or was, in this yard; what is inside comes first. */
export function YardSearch({ yardId, onShowOnMap }: { yardId: number; onShowOnMap?: (place: string) => void }) {
  const [query, setQuery] = useState('')
  const typed = query.trim()
  const term = useDebouncedValue(typed, 300)
  const searching = typed.length >= MIN_YARD_SEARCH
  const enabled = searching && term.length >= MIN_YARD_SEARCH
  const { data, error, isFetching } = useYardEntries({ yard_id: yardId, search: term, per_page: 8 }, enabled)

  const entries = getPaginatedItems(data)
  const total = getTotalCount(data)
  const pending = searching && (typed !== term || isFetching)

  return (
    <section className="card p-4 sm:p-5" aria-label={t('البحث في الساحة')}>
      <YardSearchBox value={query} onChange={setQuery} isSearching={pending} label={t('البحث في الساحة')} />

      {searching && enabled && (
        <div className={cn('mt-3 transition-opacity', pending && 'opacity-60')} aria-busy={pending}>
          {error ? (
            <p role="alert" className="py-6 text-center text-sm text-slate-600">{getErrorMessage(error, t('تعذر البحث'))}</p>
          ) : !data ? null : entries.length === 0 ? (
            <p role="status" className="py-6 text-center text-sm text-slate-500">
              {pending ? t('جاري البحث...') : t('لا توجد نتائج لـ «{{term}}» في هذه الساحة', { term })}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-xs text-slate-500">
                <span role="status">{t('عدد النتائج: {{count}}', { count: total })}</span>
                {total > entries.length && (
                  <Link
                    to={`/yard-entries?tab=all&search=${encodeURIComponent(term)}`}
                    className="font-medium text-navy-700 hover:underline"
                  >
                    {t('عرض كل النتائج')}
                  </Link>
                )}
              </div>
              <ul className="divide-y divide-slate-100">
                {entries.map((entry) => (
                  <ResultRow key={entry.id} entry={entry} onShowOnMap={onShowOnMap} />
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  )
}

function ResultRow({ entry, onShowOnMap }: { entry: YardEntry; onShowOnMap?: (place: string) => void }) {
  const cargo = getEntryCargoLabel(entry)
  const inside = entry.status === 'active'
  const place = inside ? entry.place_label : null
  const details = [
    entry.client?.name_ar ?? entry.client?.name ?? entry.external_customer_name,
    entry.driver_name,
    entry.vehicle_plate,
    entry.bayan_number && t('بيان {{number}}', { number: entry.bayan_number }),
  ].filter(Boolean)

  return (
    <li className="flex items-center gap-3">
      <Link
        to={`/yard-entries/${entry.id}`}
        className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1 rounded-md px-2 py-2.5 transition-colors hover:bg-navy-50/60"
      >
        <span className="min-w-0 flex-1 basis-56">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <bdi className="font-mono text-sm font-semibold text-navy-700">{cargo === '—' ? entry.entry_number : cargo}</bdi>
            <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', ENTRY_STATUS_COLORS[entry.status])}>
              {t(ENTRY_STATUS_LABELS[entry.status])}
            </span>
            {inside && <ExitStateBadge state={entry.exit_state} />}
          </span>
          <span className="mt-0.5 block truncate text-xs text-slate-500">
            {details.map((detail, index) => (
              <span key={index}>{index > 0 && ' · '}<bdi>{detail}</bdi></span>
            ))}
          </span>
        </span>
        <span className="shrink-0 text-xs text-slate-500 sm:text-end">
          <bdi dir="ltr" className="block font-mono">{entry.entry_number}</bdi>
          <span className="mt-0.5 block">{formatYardDateTime(entry.entered_at)}</span>
        </span>
      </Link>
      <span className="w-24 shrink-0 text-end">
        {place && onShowOnMap ? (
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => onShowOnMap(place)}
            aria-label={t('عرض {{place}} على الخريطة', { place })}
            title={t('عرض {{place}} على الخريطة', { place })}
          >
            <MapPin className="h-3.5 w-3.5" />
            <bdi dir="ltr" className="font-mono">{place}</bdi>
          </button>
        ) : (
          <bdi dir="ltr" className="font-mono text-xs text-slate-600">{place ?? '—'}</bdi>
        )}
      </span>
    </li>
  )
}
