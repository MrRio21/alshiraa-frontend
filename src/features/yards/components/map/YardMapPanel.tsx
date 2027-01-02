import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Layers, Loader2, Pencil, Plus, RefreshCw } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getErrorMessage } from '@/lib/axios'
import { t, useI18nLanguage } from '@/i18n/t'
import { useYardMap, useYardMapSearch, useYardZones } from '../../hooks/useYardMap'
import type { YardMapLevel, YardMapSection, YardMapSlot, YardMapSummary, YardZone } from '../../types/yardMap.type'
import { YARD_SLOT_STATUSES, YARD_SLOT_STATUS_LABELS, type YardSlotStatus } from '../../types/yardSlot.type'
import { findPlace, placesNamed, placesOfEntries } from '../../utils/yardMap'
import { occupancyPercent } from '../../utils/slotStatusStyle'
import { SlotStatusLegend } from '../OccupancyBar'
import { MIN_YARD_SEARCH, YardSearchBox } from '../YardSearchBox'
import { YardSlotModal } from '../YardSlotModal'
import { PlaceDialog } from './PlaceDialog'
import { SlotStack } from './SlotStack'
import { SlotEditor } from './SlotEditor'
import { ZoneFormDialog } from './ZoneFormDialog'

/** The yard as zones, slots and levels; zones are added and resized from here. */
export function YardMapPanel({ yardId, initialSearch = '' }: { yardId: number; initialSearch?: string }) {
  const lang = useI18nLanguage()
  const { data: map, isLoading, isFetching, error, refetch } = useYardMap(yardId)
  const { data: zones } = useYardZones(yardId)
  const [editing, setEditing] = useState<YardZone | 'new' | null>(null)
  const [slotForm, setSlotForm] = useState<number | 'new' | null>(null)
  const [filter, setFilter] = useState<YardSlotStatus | ''>('')
  const [selected, setSelected] = useState<{ slotId: number; level: number } | null>(null)

  const [query, setQuery] = useState(initialSearch)
  const typed = query.trim()
  const term = useDebouncedValue(typed, 300)
  const searching = typed.length >= MIN_YARD_SEARCH && term.length >= MIN_YARD_SEARCH
  // A place is found here, empty ones too; anything else is asked for.
  const named = map && searching ? placesNamed(map, term) : []
  const search = useYardMapSearch(yardId, term, searching && map !== undefined && named.length === 0)

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!map) {
    return (
      <div className="card space-y-3 p-8 text-center text-sm text-slate-600">
        <p>{getErrorMessage(error, t('تعذر تحميل خريطة الساحة'))}</p>
        <Button variant="outline" onClick={() => void refetch()}>{t('إعادة المحاولة')}</Button>
      </div>
    )
  }

  const zoneName = (zone: { name_ar: string; name_en: string | null }) =>
    lang === 'en' && zone.name_en ? zone.name_en : zone.name_ar
  const inactive = (zones ?? []).filter((zone) => !zone.is_active)
  const place = selected ? findPlace(map, selected.slotId, selected.level) : null
  const select = (slot: YardMapSlot, level: number) => setSelected({ slotId: slot.id, level })

  // Null: not searching, or no answer yet, and the whole map stays.
  const found = !searching
    ? null
    : named.length > 0
      ? named
      : search.data && !search.error
        ? placesOfEntries(map, search.data)
        : null
  const foundKeys = found && new Set(found.map((hit) => placeKey(hit.slot, hit.level)))
  const offMap = found && named.length === 0 ? (search.data?.length ?? 0) - found.length : 0
  const isSearching = typed.length >= MIN_YARD_SEARCH && (typed !== term || (named.length === 0 && search.isFetching))

  const shows = (slot: YardMapSlot, level: YardMapLevel) =>
    (!filter || level.status === filter) && (!foundKeys || foundKeys.has(placeKey(slot, level)))
  const narrowed = filter !== '' || foundKeys !== null
  const matching = (section: YardMapSection) =>
    narrowed ? section.slots.filter((slot) => slot.levels.some((level) => shows(slot, level))) : section.slots
  const isFound = foundKeys ? shows : undefined
  const openFirst = () => {
    const first = isSearching ? undefined : found?.find((hit) => shows(hit.slot, hit.level))
    if (first) select(first.slot, first.level.level)
  }
  const nothingMatches = narrowed && [...map.zones, map.unzoned].every((section) => matching(section).length === 0)

  const addButton = (
    <Can permission="yard-slots.store">
      <button type="button" className="btn-secondary" onClick={() => setSlotForm('new')} title={t('موقع واحد خارج أي منطقة')}>
        {t('موقع منفرد')}
      </button>
      <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
        <Plus className="h-4 w-4" />
        {t('إضافة منطقة')}
      </button>
    </Can>
  )

  return (
    <div className="space-y-5">
      <div className="card p-4 sm:p-5">
        <YardSearchBox
          value={query}
          onChange={setQuery}
          onEnter={openFirst}
          isSearching={isSearching}
          label={t('البحث على الخريطة')}
        />
        {searching && search.error && named.length === 0 ? (
          <p role="alert" className="mt-3 text-sm text-slate-600">{getErrorMessage(search.error, t('تعذر البحث'))}</p>
        ) : (
          found && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
              <span role="status">{t('أماكن مطابقة على الخريطة: {{count}}', { count: found.length })}</span>
              {offMap > 0 && (
                <span>
                  {t('داخل الساحة بلا مكان على الخريطة: {{count}}', { count: offMap })}{' '}
                  <Can permission="yard-entries.index">
                    <Link
                      to={`/yard-entries?search=${encodeURIComponent(term)}`}
                      className="font-medium text-navy-700 hover:underline"
                    >
                      {t('عرض السجلات')}
                    </Link>
                  </Can>
                </span>
              )}
            </div>
          )
        )}
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          <Figure label={t('إجمالي الأماكن')} value={map.summary.total} />
          <Figure label={t('مشغول')} value={map.summary.occupied} />
          <Figure label={t('متاح')} value={map.summary.available} />
          <Figure label={t('إشغال')} value={`${occupancyPercent(map.summary.occupied, map.summary.total)}%`} />
        </dl>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="input h-10 w-auto"
            aria-label={t('الحالة')}
            value={filter}
            onChange={(event) => setFilter(event.target.value as YardSlotStatus | '')}
          >
            <option value="">{t('كل الحالات')}</option>
            {YARD_SLOT_STATUSES.map((status) => (
              <option key={status} value={status}>{t(YARD_SLOT_STATUS_LABELS[status])}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn-secondary px-3"
            onClick={() => void refetch()}
            aria-label={t('تحديث الخريطة')}
            title={t('تحديث الخريطة')}
          >
            <RefreshCw className={isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
          </button>
          {addButton}
        </div>
      </div>

      {map.zones.length === 0 && map.unzoned.slots.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
          <Layers className="h-10 w-10 text-slate-300" />
          <p className="font-semibold text-slate-800">{t('لا توجد مناطق في هذه الساحة بعد')}</p>
          <p className="max-w-md text-sm text-slate-500">
            {t('أضف منطقة وحدد عدد مواقعها وأدوارها، وستُنشأ المواقع تلقائيًا.')}
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            <SlotStatusLegend />
            <span className="inline-flex items-center gap-1.5">
              <span className="flex h-3.5 w-5 items-center justify-center rounded-sm bg-navy-700">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-amber" />
              </span>
              {t('متأخرة عن موعد الخروج')}
            </span>
          </div>
          <p className="text-xs text-slate-500">{t('الدور 1 هو الأرضي. اضغط على أي مكان لعرض تفاصيله.')}</p>
        </div>
      )}

      {nothingMatches && <p className="card p-8 text-center text-sm text-slate-500">{foundKeys ? t('لا يوجد على الخريطة ما يطابق بحثك') : t('لا توجد مواقع بهذه الحالة')}</p>}

      {map.zones.map((zone) => {
        const slots = matching(zone)
        if (narrowed && slots.length === 0) return null
        const editable = zones?.find((z) => z.id === zone.id)
        return (
          <Section
            key={zone.id}
            code={zone.code}
            title={zoneName(zone)}
            summary={zone.summary}
            slots={slots}
            isFound={isFound}
            onSelect={select}
            action={
              editable ? (
                <Can permission="yard-slots.update">
                  <button type="button" className="btn-secondary btn-sm" onClick={() => setEditing(editable)}>
                    <Pencil className="h-3.5 w-3.5" />
                    {t('تعديل المنطقة')}
                  </button>
                </Can>
              ) : null
            }
          />
        )
      })}

      {matching(map.unzoned).length > 0 && (
        <Section title={t('مواقع خارج المناطق')} summary={map.unzoned.summary} slots={matching(map.unzoned)} isFound={isFound} onSelect={select} />
      )}

      {inactive.length > 0 && (
        <div className="card p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-slate-800">{t('مناطق معطلة')}</h3>
          <ul className="mt-2 divide-y divide-slate-100">
            {inactive.map((zone) => (
              <li key={zone.id} className="flex items-center justify-between gap-3 py-2 text-sm text-slate-600">
                <span className="flex items-center gap-2">
                  <span className="font-mono" dir="ltr">{zone.code}</span>
                  <span>{zoneName(zone)}</span>
                </span>
                <Can permission="yard-slots.update">
                  <button type="button" className="btn-secondary btn-sm" onClick={() => setEditing(zone)}>
                    <Pencil className="h-3.5 w-3.5" />
                    {t('تعديل المنطقة')}
                  </button>
                </Can>
              </li>
            ))}
          </ul>
        </div>
      )}

      {slotForm === 'new' && <YardSlotModal yardId={yardId} onClose={() => setSlotForm(null)} />}
      {typeof slotForm === 'number' && <SlotEditor yardId={yardId} slotId={slotForm} onClose={() => setSlotForm(null)} />}
      {editing && (
        <ZoneFormDialog yardId={yardId} zone={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
      {place && (
        <PlaceDialog
          key={`${place.slot.id}-${place.level.level}`}
          yardId={yardId}
          map={map}
          place={place}
          onEditSlot={() => {
            setSelected(null)
            setSlotForm(place.slot.id)
          }}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

const placeKey = (slot: YardMapSlot, level: YardMapLevel) => `${slot.id}-${level.level}`

function Figure({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-2xl font-bold leading-none text-navy-700 tabular-nums">{value}</dd>
    </div>
  )
}

function Section({
  code,
  title,
  summary,
  slots,
  action,
  isFound,
  onSelect,
}: {
  code?: string
  title: string
  summary: YardMapSummary
  slots: YardMapSlot[]
  action?: React.ReactNode
  isFound?: (slot: YardMapSlot, level: YardMapLevel) => boolean
  onSelect: (slot: YardMapSlot, level: number) => void
}) {
  return (
    <section className="card p-4 sm:p-5" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {code && (
            <span
              className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg bg-navy-700 px-2 font-mono font-semibold text-white"
              dir="ltr"
            >
              {code}
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-slate-800">{title}</h3>
            <p className="text-xs text-slate-500 tabular-nums">
              {t('{{occupied}} مشغول من {{total}} مكان', { occupied: summary.occupied, total: summary.total })}
            </p>
          </div>
        </div>
        {action}
      </div>
      <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] items-end gap-3">
        {slots.map((slot) => (
          <SlotStack
            key={slot.id}
            slot={slot}
            isFound={isFound && ((level) => isFound(slot, level))}
            onSelect={(level) => onSelect(slot, level)}
          />
        ))}
      </div>
    </section>
  )
}
