import { useShipments } from '@/features/shipments/hooks/useShipments'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { RecentShipments } from './RecentShipments'
import { t } from '@/i18n/t'

export function RecentActivitySection() {
  const { data: shipmentsData, isLoading } = useShipments({
    per_page: 8,
    sort_by: 'created_at',
    sort_dir: 'desc',
  })

  const recentShipments = getPaginatedItems(shipmentsData)

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-800">{t('النشاط الأخير')}</h2>
      <RecentShipments shipments={recentShipments} isLoading={isLoading} />
    </div>
  )
}
