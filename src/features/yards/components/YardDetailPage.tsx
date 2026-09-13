import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  Pencil,
  Trash2,
  Warehouse,
  Calendar,
  LayoutGrid,
  DollarSign,
  ClipboardList,
  History,
  MapPin,
} from 'lucide-react'
import { useYard, useDeleteYard } from '../hooks/useYards'
import { useYardSlots } from '../hooks/useYardSlots'
import { useYardEntries } from '@/features/yard-entries/hooks/useYardEntries'
import { useCities } from '@/features/cities/hooks/useCities'
import { getYardDisplayName } from '../types/yard.type'
import {
  ENTRY_STATUS_COLORS,
  ENTRY_STATUS_LABELS,
  getEntryCargoLabel,
  getEntrySlot,
  type YardEntryStatus,
} from '@/features/yard-entries/types/yardEntry.type'
import { formatYardDateTime, formatYardStayDuration } from '@/features/yard-entries/utils/yardStay'
import { YardServiceRatesSection } from '@/features/yard-service-rates/components/YardServiceRatesSection'
import { YardSlotsPanel } from './YardSlotsPanel'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { t } from '@/i18n/t'

type YardTab = 'overview' | 'slots' | 'present' | 'history' | 'rates'

function DetailCard({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="card p-4 sm:p-6">
      <div className="flex items-center gap-2 mb-4 text-navy-700">
        {icon}
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      {children}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="min-w-0 break-words font-medium text-slate-800 text-end">{value ?? '—'}</span>
    </div>
  )
}

export function YardDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const yardId = id ? parseInt(id, 10) : 0
  const [tab, setTab] = useState<YardTab>('overview')
  const { data: yard, isLoading } = useYard(yardId)
  const { mutate: deleteYard, isPending: isDeleting } = useDeleteYard()
  const { data: citiesData } = useCities({ per_page: 200, status: 'all' })
  const cities = getPaginatedItems(citiesData)
  const { data: slotsData } = useYardSlots(yardId, { per_page: 1 }, !!yard)
  const { data: activeEntriesData } = useYardEntries(
    { yard_id: yardId, status: 'active', per_page: 1 },
    !!yard
  )
  const slotsTotal = getTotalCount(slotsData)
  const activeEntriesTotal = getTotalCount(activeEntriesData)

  const handleDelete = () => {
    if (!yard) return
    if (confirm(`هل أنت متأكد من حذف الساحة "${yard.name_ar}"؟`)) {
      deleteYard(yard.id, { onSuccess: () => navigate('/yards') })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!yard) {
    return <div className="p-8 text-center text-slate-500">{t('الساحة غير موجودة')}</div>
  }

  const cityName =
    yard.city?.name_ar ??
    yard.city?.name ??
    cities.find((city) => city.id === yard.city_id)?.name_ar ??
    '—'

  const tabs: { id: YardTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: t('نظرة عامة'), icon: <LayoutGrid className="h-4 w-4" /> },
    { id: 'slots', label: t('أماكن الساحة'), icon: <MapPin className="h-4 w-4" /> },
    { id: 'present', label: t('الموجود حالياً'), icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'history', label: t('سجل الحركة'), icon: <History className="h-4 w-4" /> },
    { id: 'rates', label: t('الأسعار والخدمات'), icon: <DollarSign className="h-4 w-4" /> },
  ]

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yards" className="hover:text-navy-700 transition-colors">
              
              {t('الساحات')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تفاصيل الساحة')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{getYardDisplayName(yard)}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-2 text-sm text-slate-500">
            <span className="font-mono" dir="ltr">
              {yard.code}
            </span>
            <span>•</span>
            <span>{cityName}</span>
            {yard.capacity != null && (
              <>
                <span>•</span>
                <span>{t('السعة:')} {yard.capacity}</span>
              </>
            )}
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                yard.is_active
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {yard.is_active ? t('نشط') : t('غير نشط')}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <Link to="/yards">
            <Button variant="outline">{t('العودة للقائمة')}</Button>
          </Link>
          <Can permission="yards.update">
            <Link to={`/yards/${yard.id}/edit`}>
              <Button>
                <Pencil className="h-4 w-4 ms-2" />
                
                {t('تعديل')}
              </Button>
            </Link>
          </Can>
          <Can permission="yards.destroy">
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin ms-2" />
              ) : (
                <Trash2 className="h-4 w-4 ms-2" />
              )}
              
              {t('حذف')}
            </Button>
          </Can>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md transition-colors ${
              tab === item.id
                ? 'bg-navy-700 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {item.icon}
            {t(item.label)}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="card p-4">
              <p className="text-xs text-slate-500">{t('المواقع')}</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{slotsTotal}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">{t('الموجود حالياً')}</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{activeEntriesTotal}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">{t('السعة')}</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{yard.capacity ?? '—'}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">{t('الحالة')}</p>
              <p className="text-lg font-bold text-slate-800 mt-1">
                {yard.is_active ? t('نشط') : t('غير نشط')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <DetailCard icon={<Warehouse className="h-5 w-5" />} title={t('بيانات الساحة')}>
              <div className="space-y-3">
                <DetailRow label={t('الرمز:')} value={<span dir="ltr">{yard.code}</span>} />
                <DetailRow label={t('الاسم بالعربية:')} value={yard.name_ar} />
                <DetailRow
                  label={t('الاسم بالإنجليزية:')}
                  value={yard.name_en ? <span dir="ltr">{yard.name_en}</span> : '—'}
                />
                <DetailRow label={t('المدينة:')} value={cityName} />
                <DetailRow label={t('الموقع:')} value={yard.location ?? '—'} />
                <DetailRow label={t('السعة:')} value={yard.capacity ?? '—'} />
                <DetailRow label={t('ملاحظات:')} value={yard.notes ?? '—'} />
              </div>
            </DetailCard>

            <DetailCard icon={<Calendar className="h-5 w-5" />} title={t('التواريخ')}>
              <div className="space-y-3">
                <DetailRow label={t('تاريخ الإنشاء:')} value={formatYardDateTime(yard.created_at)} />
                <DetailRow label={t('آخر تحديث:')} value={formatYardDateTime(yard.updated_at)} />
              </div>
            </DetailCard>
          </div>
        </div>
      )}

      {tab === 'slots' && <YardSlotsPanel yardId={yard.id} enabled />}

      {tab === 'present' && (
        <YardEntriesTab
          yardId={yard.id}
          status="active"
          emptyLabel={t('لا توجد سجلات داخل هذه الساحة حالياً')}
        />
      )}

      {tab === 'history' && (
        <YardEntriesTab
          yardId={yard.id}
          emptyLabel={t('لا يوجد سجل حركة لهذه الساحة بعد')}
        />
      )}

      {tab === 'rates' && (
        <YardServiceRatesSection yardId={yard.id} embedded enabled={tab === 'rates'} />
      )}
    </div>
  )
}

function YardEntriesTab({
  yardId,
  status,
  emptyLabel,
}: {
  yardId: number
  status?: 'active' | 'exited'
  emptyLabel: string
}) {
  const { data, isLoading } = useYardEntries(
    { yard_id: yardId, status, per_page: 100, sort_by: 'entered_at', sort_dir: 'desc' },
    true
  )
  const entries = useMemo(() => getPaginatedItems(data), [data])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  if (entries.length === 0) {
    return <div className="card p-8 text-center text-slate-500">{emptyLabel}</div>
  }

  return (
      <div className="table-container">
      <table className="w-full">
        <thead className="table-header">
          <tr>
            <th className="table-header-cell">{t('رقم الدخول')}</th>
            <th className="table-header-cell">{t('الحاوية / الحمولة')}</th>
            <th className="table-header-cell">{t('الموقع')}</th>
            <th className="table-header-cell">{t('المدة')}</th>
            <th className="table-header-cell">{t('الحالة')}</th>
            <th className="table-header-cell">{t('وقت الدخول')}</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const slot = getEntrySlot(entry)
            return (
              <tr key={entry.id} className="table-row">
                <td className="table-cell">
                  <Link
                    to={`/yard-entries/${entry.id}`}
                    className="font-medium text-navy-700 hover:underline"
                    dir="ltr"
                  >
                    {entry.entry_number}
                  </Link>
                </td>
                <td className="table-cell text-slate-600">{getEntryCargoLabel(entry)}</td>
                <td className="table-cell font-mono text-sm" dir="ltr">
                  {slot?.slot_code ?? '—'}
                </td>
                <td className="table-cell text-slate-600">
                  {formatYardStayDuration(entry.entered_at, entry.exit?.exited_at)}
                </td>
                <td className="table-cell">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      ENTRY_STATUS_COLORS[entry.status as YardEntryStatus] ?? ''
                    }`}
                  >
                    {t(ENTRY_STATUS_LABELS[entry.status as YardEntryStatus]) ?? entry.status}
                  </span>
                </td>
                <td className="table-cell text-sm text-slate-600">
                  {formatYardDateTime(entry.entered_at)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
