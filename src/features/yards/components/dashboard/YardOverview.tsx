import { Gauge, Loader2, LogOut, MapPin, Package } from 'lucide-react'
import { useYardEntries } from '@/features/yard-entries/hooks/useYardEntries'
import { useYardExits } from '@/features/yard-entries/hooks/useYardExits'
import { formatYardDateTime } from '@/features/yard-entries/utils/yardStay'
import { t, useI18nLanguage } from '@/i18n/t'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useYardMap } from '../../hooks/useYardMap'
import type { Yard } from '../../types/yard.type'
import type { YardMapSection } from '../../types/yardMap.type'
import { occupancyPercent } from '../../utils/slotStatusStyle'
import { countPlaces } from '../../utils/yardMap'
import { OccupancyBar, SlotStatusLegend } from '../OccupancyBar'
import { OverviewStat } from './OverviewStat'
import { RecentEntriesTable } from './RecentEntriesTable'
import { RecentExitsTable } from './RecentExitsTable'
import { UnpaidExitsPanel } from './UnpaidExitsPanel'
import { YardSearch } from './YardSearch'

/** Everything here is about this yard alone. */
export function YardOverview({
  yardId,
  details,
  cityName,
  onShowOnMap,
}: {
  yardId: number
  details?: Yard
  cityName: string | null
  onShowOnMap: (place: string) => void
}) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const lang = useI18nLanguage()
  const seesEntries = hasPermission('yard-entries.index')
  const seesExits = hasPermission('yard-exits.index')
  const seesPlaces = hasPermission('yard-slots.index')

  const { data: inside } = useYardEntries({ yard_id: yardId, status: 'active', per_page: 1 }, seesEntries)
  const { data: entries, isLoading: entriesLoading } = useYardEntries(
    { yard_id: yardId, per_page: 6, sort_by: 'entered_at', sort_dir: 'desc' },
    seesEntries,
  )
  const { data: exits, isLoading: exitsLoading } = useYardExits(
    { yard_id: yardId, state: 'released', per_page: 6, sort_by: 'exited_at', sort_dir: 'desc' },
    seesExits,
  )
  const { data: map, isLoading: mapLoading } = useYardMap(seesPlaces ? yardId : 0)

  const sections: { key: string; code?: string; name: string; section: YardMapSection }[] = map
    ? [
        ...map.zones.map((zone) => ({
          key: String(zone.id),
          code: zone.code,
          name: lang === 'en' && zone.name_en ? zone.name_en : zone.name_ar,
          section: zone,
        })),
        ...(map.unzoned.slots.length > 0
          ? [{ key: 'unzoned', name: t('مواقع خارج المناطق'), section: map.unzoned }]
          : []),
      ]
    : []

  return (
    <div className="space-y-5">
      {seesEntries && <YardSearch yardId={yardId} onShowOnMap={seesPlaces ? onShowOnMap : undefined} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {seesEntries && (
          <OverviewStat
            emphasis
            label={t('داخل الساحة الآن')}
            value={inside ? getTotalCount(inside) : '—'}
            hint={t('إدخالات لم تخرج بعد')}
            icon={Package}
            href="/yard-entries"
          />
        )}
        {seesPlaces && (
          <>
            <OverviewStat
              label={t('نسبة الإشغال')}
              value={map ? `${occupancyPercent(map.summary.occupied, map.summary.total)}%` : '—'}
              hint={
                map &&
                t('{{occupied}} مشغول من {{total}} مكان', { occupied: map.summary.occupied, total: map.summary.total })
              }
              icon={Gauge}
            >
              {map && <OccupancyBar counts={countPlaces([...map.zones, map.unzoned])} total={map.summary.total} />}
            </OverviewStat>
            <OverviewStat
              label={t('الأماكن المتاحة')}
              value={map ? map.summary.available : '—'}
              hint={map && t('من إجمالي {{total}} مكان', { total: map.summary.total })}
              icon={MapPin}
            />
          </>
        )}
        {seesExits && (
          <OverviewStat
            label={t('خرجت من الساحة')}
            value={exits ? getTotalCount(exits) : '—'}
            hint={t('غادرت فعلًا، بدون المنتظرة للسداد')}
            icon={LogOut}
            href="/yard-exits"
          />
        )}
      </div>

      {seesExits && <UnpaidExitsPanel yardId={yardId} />}

      {seesPlaces && (
        <section className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-slate-800">{t('الإشغال حسب المنطقة')}</h2>
            <SlotStatusLegend />
          </div>
          {mapLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
            </div>
          ) : sections.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {map ? t('لا توجد مناطق في هذه الساحة بعد') : t('تعذر تحميل خريطة الساحة')}
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {sections.map(({ key, code, name, section }) => (
                <li key={key} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 sm:flex-nowrap">
                  <span className="flex w-full min-w-0 items-center gap-2 text-sm text-slate-700 sm:w-56 sm:shrink-0">
                    {code && <bdi dir="ltr" className="font-mono font-semibold text-navy-700">{code}</bdi>}
                    <span className="truncate">{name}</span>
                  </span>
                  <OccupancyBar counts={countPlaces([section])} total={section.summary.total} className="min-w-0 flex-1" />
                  <span className="w-20 shrink-0 text-end text-sm text-slate-600 tabular-nums" dir="ltr">
                    {section.summary.occupied} / {section.summary.total}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {seesEntries && <RecentEntriesTable entries={getPaginatedItems(entries)} isLoading={entriesLoading} />}
        {seesExits && <RecentExitsTable exits={getPaginatedItems(exits)} isLoading={exitsLoading} />}
      </div>

      {details && (
        <section className="card p-4 sm:p-5">
          <h2 className="text-[15px] font-semibold text-slate-800">{t('بيانات الساحة')}</h2>
          <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
            <Detail label={t('الرمز')} value={<bdi dir="ltr">{details.code}</bdi>} />
            <Detail label={t('الاسم بالعربية')} value={details.name_ar} />
            <Detail label={t('الاسم بالإنجليزية')} value={details.name_en && <bdi dir="ltr">{details.name_en}</bdi>} />
            <Detail label={t('المدينة')} value={cityName} />
            <Detail label={t('الموقع')} value={details.location} />
            <Detail label={t('السعة')} value={details.capacity} />
            <Detail label={t('تاريخ الإنشاء')} value={formatYardDateTime(details.created_at)} />
            <Detail label={t('آخر تحديث')} value={formatYardDateTime(details.updated_at)} />
            {details.notes && <Detail label={t('ملاحظات')} value={details.notes} className="sm:col-span-2 lg:col-span-4" />}
          </dl>
        </section>
      )}
    </div>
  )
}

function Detail({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-slate-800">{value ?? '—'}</dd>
    </div>
  )
}
