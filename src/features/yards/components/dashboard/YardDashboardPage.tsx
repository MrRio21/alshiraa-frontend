import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { LogIn, LogOut, Warehouse, Package, Gauge, MapPin, Loader2 } from 'lucide-react'
import { useYards } from '../../hooks/useYards'
import { useYardsOccupancy } from '../../hooks/useYardsOccupancy'
import { useYardEntries } from '@/features/yard-entries/hooks/useYardEntries'
import { useYardExits } from '@/features/yard-entries/hooks/useYardExits'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useResourceOptions } from '@/lib/resourceOptions'
import { OverviewStat } from './OverviewStat'
import { YardOccupancyCard } from './YardOccupancyCard'
import { RecentEntriesTable } from './RecentEntriesTable'
import { RecentExitsTable } from './RecentExitsTable'
import { OccupancyBar, SlotStatusLegend } from '../OccupancyBar'
import { occupancyPercent } from '../../utils/slotStatusStyle'
import { Can } from '@/components/shared/Can'
import { t } from '@/i18n/t'

export function YardDashboardPage() {
  const { data: yardsData, isLoading: yardsLoading } = useYards({ per_page: 200, status: 'all' })
  const yards = getPaginatedItems(yardsData)
  const activeYards = yards.filter((yard) => yard.is_active).length

  const { occupancy, totals, isLoading: occupancyLoading } = useYardsOccupancy(yards)
  const percent = occupancyPercent(totals.occupied, totals.usable)

  const { data: cities } = useResourceOptions('cities')
  const cityNameById = useMemo(() => new Map((cities ?? []).map((city) => [city.id, city.name])), [cities])

  const { data: activeCountData } = useYardEntries({ per_page: 1, status: 'active' })
  const activeEntriesCount = getTotalCount(activeCountData)

  const { data: recentEntriesData, isLoading: entriesLoading } = useYardEntries({
    per_page: 6,
    sort_by: 'entered_at',
    sort_dir: 'desc',
  })
  const { data: recentExitsData, isLoading: exitsLoading } = useYardExits({
    per_page: 6,
    sort_by: 'exited_at',
    sort_dir: 'desc',
  })

  // Active yards first, busiest first.
  const sortedOccupancy = useMemo(
    () =>
      [...occupancy].sort(
        (a, b) =>
          Number(b.yard.is_active) - Number(a.yard.is_active) ||
          occupancyPercent(b.occupiedCount, b.usableCount) - occupancyPercent(a.occupiedCount, a.usableCount)
      ),
    [occupancy]
  )

  const dash = '—'

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-xl font-bold text-slate-900">{t('نظرة عامة على الساحات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{t('الإشغال والحركة في كل الساحات الآن')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Can permission="yard-exits.store">
            <Link to="/yards/outbound" className="btn-secondary">
              <LogOut className="h-4 w-4" />
              {t('تسجيل خروج')}
            </Link>
          </Can>
          <Can permission="yard-entries.store">
            <Link to="/yard-entries/new" className="btn-primary">
              <LogIn className="h-4 w-4" />
              {t('تسجيل دخول')}
            </Link>
          </Can>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <OverviewStat
          emphasis
          label={t('داخل الساحات الآن')}
          value={activeEntriesCount}
          hint={t('إدخالات لم تخرج بعد')}
          icon={Package}
          href="/yard-entries"
        />
        <OverviewStat
          label={t('نسبة الإشغال')}
          value={occupancyLoading ? dash : `${percent}%`}
          hint={occupancyLoading ? undefined : `${totals.occupied} ${t('مشغول من')} ${totals.usable} ${t('موقع صالح')}`}
          icon={Gauge}
        >
          {!occupancyLoading && (
            <OccupancyBar
              counts={{ occupied: totals.occupied, reserved: totals.reserved, available: totals.empty, maintenance: 0, inactive: 0 }}
              total={totals.usable}
            />
          )}
        </OverviewStat>
        <OverviewStat
          label={t('المواقع المتاحة')}
          value={occupancyLoading ? dash : totals.empty}
          hint={occupancyLoading ? undefined : `${t('من إجمالي')} ${totals.total} ${t('موقع')}${totals.reserved ? ` · ${totals.reserved} ${t('محجوز')}` : ''}`}
          icon={MapPin}
        />
        <OverviewStat
          label={t('الساحات النشطة')}
          value={yardsLoading ? dash : activeYards}
          hint={yardsLoading ? undefined : `${t('من')} ${yards.length} ${t('ساحة')}`}
          icon={Warehouse}
          href="/yards"
        />
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-slate-800">{t('الإشغال حسب الساحة')}</h2>
          <SlotStatusLegend />
        </div>

        {yardsLoading || occupancyLoading ? (
          <div className="card flex items-center justify-center py-14">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        ) : sortedOccupancy.length === 0 ? (
          <div className="card py-14 text-center">
            <Warehouse className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm text-slate-500">{t('لا توجد ساحات بعد')}</p>
            <Can permission="yards.store">
              <Link to="/yards/new" className="btn-primary btn-sm mt-4 inline-flex">
                {t('إضافة ساحة')}
              </Link>
            </Can>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {sortedOccupancy.map((item) => (
              <YardOccupancyCard
                key={item.yard.id}
                data={item}
                cityName={item.yard.city?.name ?? (item.yard.city_id ? cityNameById.get(item.yard.city_id) : null)}
              />
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <RecentEntriesTable entries={getPaginatedItems(recentEntriesData)} isLoading={entriesLoading} />
        <RecentExitsTable exits={getPaginatedItems(recentExitsData)} isLoading={exitsLoading} />
      </div>
    </div>
  )
}
