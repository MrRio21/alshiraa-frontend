import { Link } from 'react-router-dom'
import { LogIn, Warehouse, MapPin, ClipboardList, LayoutGrid, CheckCircle2 } from 'lucide-react'
import { useYards } from '../../hooks/useYards'
import { useYardsOccupancy } from '../../hooks/useYardsOccupancy'
import { useYardEntries } from '@/features/yard-entries/hooks/useYardEntries'
import { useYardExits } from '@/features/yard-entries/hooks/useYardExits'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { KpiCard } from '@/features/dashboard/components/KpiCard'
import { YardMapCard } from './YardMapCard'
import { RecentEntriesTable } from './RecentEntriesTable'
import { RecentExitsTable } from './RecentExitsTable'
import { Can } from '@/components/shared/Can'
import { t } from '@/i18n/t'

export function YardDashboardPage() {
  const { data: yardsData } = useYards({ per_page: 200, status: 'all' })
  const yards = getPaginatedItems(yardsData)
  const yardsTotal = getTotalCount(yardsData)
  const activeYards = yards.filter((yard) => yard.is_active).length

  const { occupancy, totals, isLoading: occupancyLoading } = useYardsOccupancy(yards)

  const { data: activeCountData } = useYardEntries({ per_page: 1, status: 'active' })
  const activeEntriesCount = getTotalCount(activeCountData)

  const { data: recentEntriesData } = useYardEntries({
    per_page: 8,
    sort_by: 'entered_at',
    sort_dir: 'desc',
  })
  const recentEntries = getPaginatedItems(recentEntriesData)

  const { data: recentExitsData } = useYardExits({
    per_page: 8,
    sort_by: 'exited_at',
    sort_dir: 'desc',
  })
  const recentExits = getPaginatedItems(recentExitsData)

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('نظرة عامة على الساحات')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            
            {t('ملخص تشغيلي من بيانات وحدة الساحات الحالية')}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Can permission="yard-entries.store">
            <Link to="/yard-entries/new">
              <button type="button" className="btn-primary">
                <LogIn className="w-4 h-4" />
                
                {t('تسجيل دخول')}
              </button>
            </Link>
          </Can>
          <Can permission="yards.index">
            <Link to="/yards">
              <button type="button" className="btn-secondary">
                <Warehouse className="w-4 h-4" />
                
                {t('الساحات')}
              </button>
            </Link>
          </Can>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <KpiCard title={t('عدد الساحات')} value={yardsTotal} icon={Warehouse} variant="navy" href="/yards" />
        <KpiCard
          title={t('الساحات النشطة')}
          value={activeYards}
          subtitle={t('حسب حالة التفعيل')}
          icon={CheckCircle2}
          variant="success"
          href="/yards"
        />
        <KpiCard
          title={t('الموجود حالياً داخل الساحات')}
          value={activeEntriesCount}
          subtitle={t('سجلات بحالة داخل الساحة')}
          icon={ClipboardList}
          variant="info"
          href="/yard-entries"
        />
        <KpiCard
          title={t('الأماكن المتاحة')}
          value={occupancyLoading ? '—' : totals.empty}
          subtitle={occupancyLoading ? undefined : `من ${totals.total} موقع`}
          icon={MapPin}
          variant="blue"
          href="/yards"
        />
        <KpiCard
          title={t('الأماكن المشغولة')}
          value={occupancyLoading ? '—' : totals.occupied}
          subtitle={t('حسب حالة الموقع')}
          icon={LayoutGrid}
          variant="warning"
          href="/yards"
        />
      </div>

      <YardMapCard occupancy={occupancy} isLoading={occupancyLoading} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <RecentEntriesTable entries={recentEntries} />
        <RecentExitsTable exits={recentExits} />
      </div>
    </div>
  )
}
