import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { LogIn, LogOut, MapPin, ClipboardList, Plus } from 'lucide-react'
import { useYards } from '../../hooks/useYards'
import { useYardsOccupancy } from '../../hooks/useYardsOccupancy'
import { useYardEntries } from '@/features/yard-entries/hooks/useYardEntries'
import { useYardExits } from '@/features/yard-entries/hooks/useYardExits'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { groupEntriesByBatch } from '@/features/yard-entries/utils/groupEntriesByBatch'
import { KpiCard } from '@/features/dashboard/components/KpiCard'
import { YardMapCard } from './YardMapCard'
import { RecentEntriesTable } from './RecentEntriesTable'

function isToday(dateStr: string) {
  const d = new Date(dateStr)
  const now = new Date()
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  )
}

export function YardDashboardPage() {
  const { data: yardsData } = useYards({ per_page: 200 })
  const yards = getPaginatedItems(yardsData)

  const { occupancy, totals, isLoading: occupancyLoading } = useYardsOccupancy(yards)

  const { data: activeCountData } = useYardEntries({ per_page: 1, status: 'active' })
  const activeEntriesCount = getTotalCount(activeCountData)

  const { data: recentEntriesData, isLoading: entriesLoading } = useYardEntries({
    per_page: 100,
    sort_by: 'entered_at',
    sort_dir: 'desc',
  })
  const recentEntries = getPaginatedItems(recentEntriesData)
  const entriesToday = useMemo(
    () => recentEntries.filter((e) => isToday(e.entered_at)).length,
    [recentEntries]
  )

  const { data: recentExitsData } = useYardExits({
    per_page: 100,
    sort_by: 'exited_at',
    sort_dir: 'desc',
  })
  const recentExits = getPaginatedItems(recentExitsData)
  const exitsToday = useMemo(
    () => recentExits.filter((e) => isToday(e.exited_at)).length,
    [recentExits]
  )

  const recentGroups = useMemo(
    () => groupEntriesByBatch(recentEntries).slice(0, 8),
    [recentEntries]
  )

  return (
    <div className="space-y-6 animate-slide-up" dir="rtl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-slate-800">لوحة قيادة الساحات</h1>
          <p className="text-slate-500 text-sm mt-0.5">نظرة عامة على حركة الدخول والخروج والإشغال</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/yards/inbound">
            <button type="button" className="btn-primary">
              <LogIn className="w-4 h-4" />
              حركة الدخول
            </button>
          </Link>
          <Link to="/yards/outbound">
            <button type="button" className="btn-secondary">
              <LogOut className="w-4 h-4" />
              الخروج والفوترة
            </button>
          </Link>
          <Link to="/yards">
            <button type="button" className="btn-secondary">
              <MapPin className="w-4 h-4" />
              إدارة الساحات
            </button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="إخراج اليوم" value={exitsToday} icon={LogOut} variant="warning" href="/yards/outbound" />
        <KpiCard title="إدخال اليوم" value={entriesToday} icon={LogIn} variant="success" href="/yards/inbound" />
        <KpiCard
          title="المواقع المتاحة"
          value={occupancyLoading ? '—' : `${totals.empty}/${totals.total}`}
          subtitle="فارغ من إجمالي المواقع"
          icon={MapPin}
          variant="navy"
          href="/yards"
        />
        <KpiCard
          title="الطلبيات النشطة"
          value={activeEntriesCount}
          subtitle="داخل الساحة حاليًا"
          icon={ClipboardList}
          variant="info"
          href="/yard-entries"
        />
      </div>

      <YardMapCard occupancy={occupancy} isLoading={occupancyLoading} />

      <RecentEntriesTable groups={recentGroups} />

      {!entriesLoading && yards.length === 0 && (
        <div className="card p-8 text-center">
          <p className="text-slate-500 mb-3">لا توجد ساحات مسجّلة بعد</p>
          <Link to="/yards/new">
            <button type="button" className="btn-primary mx-auto">
              <Plus className="w-4 h-4" />
              إضافة ساحة جديدة
            </button>
          </Link>
        </div>
      )}
    </div>
  )
}
