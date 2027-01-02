import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronLeft,
  ClipboardList,
  DollarSign,
  History,
  Layers,
  LayoutGrid,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
} from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useYardEntries } from '@/features/yard-entries/hooks/useYardEntries'
import {
  ENTRY_STATUS_COLORS,
  ENTRY_STATUS_LABELS,
  getEntryCargoLabel,
  getEntryContainerNote,
  getEntrySlot,
  type YardEntryStatus,
} from '@/features/yard-entries/types/yardEntry.type'
import { formatYardDateTime, formatYardStayDuration } from '@/features/yard-entries/utils/yardStay'
import { YardServiceRatesSection } from '@/features/yard-service-rates/components/YardServiceRatesSection'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useResourceOptions } from '@/lib/resourceOptions'
import { useAuthStore } from '@/store/authStore'
import { useCurrentYard } from '../hooks/useCurrentYard'
import { useYard } from '../hooks/useYards'
import type { YardOption } from '../types/yard.type'
import { YardOverview } from './dashboard/YardOverview'
import { YardMapPanel } from './map/YardMapPanel'
import { t } from '@/i18n/t'

/** The first one the user may see is what opens. */
const TABS = [
  { id: 'map', label: 'الخريطة والمناطق', icon: Layers, permission: 'yard-slots.index' },
  { id: 'overview', label: 'نظرة عامة', icon: LayoutGrid },
  { id: 'present', label: 'الموجود حالياً', icon: ClipboardList, permission: 'yard-entries.index' },
  { id: 'history', label: 'سجل الحركة', icon: History, permission: 'yard-entries.index' },
  { id: 'rates', label: 'الأسعار والخدمات', icon: DollarSign, permission: 'yard-service-rates.index' },
] as const

type YardTab = (typeof TABS)[number]['id']

/** One yard: its overview, map, movement and prices, with check-in and check-out into it. */
export function YardWorkspace({
  yard,
  canCheckIn,
  switcher,
  actions,
}: {
  yard: YardOption
  canCheckIn: boolean
  switcher?: ReactNode
  actions?: ReactNode
}) {
  const [chosenTab, setTab] = useState<YardTab | null>(null)
  /** The place the overview's search asked to see. */
  const [mapSearch, setMapSearch] = useState('')
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { hasChoice } = useCurrentYard()
  const { data: details } = useYard(hasPermission('yards.show') ? yard.id : undefined)
  const { data: cities } = useResourceOptions('cities')
  const cityName =
    details?.city?.name_ar ?? details?.city?.name ?? cities?.find((city) => city.id === yard.city_id)?.name ?? null
  const tabs = TABS.filter((item) => !('permission' in item) || hasPermission(item.permission))
  const tab = chosenTab ?? tabs[0].id

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {hasChoice && (
            <Can permission="yards.index">
              <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
                <Link to="/yards" className="transition-colors hover:text-navy-700">
                  {t('كل الساحات')}
                </Link>
                <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
                <span>{t('تفاصيل الساحة')}</span>
              </div>
            </Can>
          )}
          <h1 className="font-display text-xl font-bold text-slate-900">{yard.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
            <bdi className="font-mono" dir="ltr">{yard.code}</bdi>
            {cityName && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {cityName}
              </span>
            )}
            {!canCheckIn && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{t('غير نشط')}</span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {switcher}
          {actions}
          <Can permission="yards.update">
            <Link to={`/yards/${yard.id}/edit`} className="btn-secondary">
              <Pencil className="h-4 w-4" />
              {t('تعديل')}
            </Link>
          </Can>
          {canCheckIn && (
            <>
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
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => {
              setMapSearch('')
              setTab(id)
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
              tab === id ? 'bg-navy-700 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" />
            {t(label)}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <YardOverview
          yardId={yard.id}
          details={details}
          cityName={cityName}
          onShowOnMap={(place) => {
            setMapSearch(place)
            setTab('map')
          }}
        />
      )}
      {tab === 'map' && <YardMapPanel yardId={yard.id} initialSearch={mapSearch} />}
      {tab === 'present' && (
        <YardEntriesTab yardId={yard.id} status="active" emptyLabel={t('لا توجد سجلات داخل هذه الساحة حالياً')} />
      )}
      {tab === 'history' && <YardEntriesTab yardId={yard.id} emptyLabel={t('لا يوجد سجل حركة لهذه الساحة بعد')} />}
      {tab === 'rates' && <YardServiceRatesSection yardId={yard.id} />}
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
                <td className="table-cell text-slate-600">
                  {getEntryCargoLabel(entry)}
                  {getEntryContainerNote(entry) && <span className="block truncate text-xs text-slate-500">{getEntryContainerNote(entry)}</span>}
                </td>
                <td className="table-cell font-mono text-sm" dir="ltr">
                  {entry.place_label ?? slot?.slot_code ?? '—'}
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
