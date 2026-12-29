import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, Eye, Trash2, ClipboardList, LogOut } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useYardEntries, useDeleteYardEntry } from '../hooks/useYardEntries'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { useYardFilter } from '@/features/yards/hooks/useCurrentYard'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { formatYardDateTime, formatYardStayDuration } from '../utils/yardStay'
import {
  ENTRY_TYPE_LABELS,
  ENTRY_STATUS_LABELS,
  ENTRY_STATUS_COLORS,
  ENTRY_TYPES,
  getEntrySlot,
  getEntryYardName,
  getEntryCargoLabel,
  getEntryContainerNote,
  type YardEntryStatus,
  type YardEntryType,
} from '../types/yardEntry.type'
import { ExitStateBadge } from './ExitStateBadge'
import { t } from '@/i18n/t'

const selectClassName = 'input h-9 w-full min-w-0 sm:w-auto'

type ListTab = 'active' | 'all'

export function YardEntriesListPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const [tab, setTab] = useState<ListTab>(searchParams.get('tab') === 'all' ? 'all' : 'active')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [typeFilter, setTypeFilter] = useState<string>('')
  const yard = useYardFilter()
  const [clientId, setClientId] = useState<number | null>(null)

  const statusParam = useMemo(() => {
    if (tab === 'active') return 'active'
    return statusFilter || undefined
  }, [tab, statusFilter])

  const { data, isPending: isLoading, error } = useYardEntries({
    page,
    per_page: 12,
    search: search || undefined,
    status: statusParam as YardEntryStatus | undefined,
    entry_type: typeFilter !== '' ? (typeFilter as YardEntryType) : undefined,
    yard_id: yard.yardId ?? undefined,
    client_id: clientId ?? undefined,
    sort_by: 'entered_at',
    sort_dir: 'desc',
  }, !yard.isLoading)
  const { mutate: deleteEntry } = useDeleteYardEntry()

  const entries = getPaginatedItems(data)
  const total = getTotalCount(data)
  const columns = yard.spansYards ? 10 : 9

  const handleTab = (next: ListTab) => {
    setTab(next)
    setPage(1)
    setSearchParams(next === 'active' ? {} : { tab: next })
  }

  const handleDelete = (id: number, ref: string, yardId: number) => {
    if (confirm(`هل أنت متأكد من حذف سجل الدخول "${ref}"؟`)) {
      deleteEntry({ id, yardId })
    }
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  const tabs: { id: ListTab; label: string }[] = [
    { id: 'active', label: t('داخل الساحة') },
    { id: 'all', label: t('الكل') },
  ]

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('سجلات الدخول')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{yard.spansYards ? t('الحركة التشغيلية للساحات —') : t('الحركة التشغيلية للساحة —')} {total}  {t('سجل')}</p>
        </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Can permission="yard-entries.store">
            <Link to="/yards/inbound">
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
              >
                
                {t('دخول دفعة')}
              </button>
            </Link>
          </Can>
          <Can permission="yard-entries.store">
            <Link to="/yard-entries/new">
              <button type="button" className="btn-primary">
                <Plus className="w-4 h-4" />
                
                {t('تسجيل دخول')}
              </button>
            </Link>
          </Can>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleTab(item.id)}
            className={`px-3 py-1.5 text-sm rounded-md ${
              tab === item.id ? 'bg-navy-700 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {t(item.label)}
          </button>
        ))}
      </div>

      <div className="card px-4 py-3">
        <div className="flex flex-wrap gap-3">
          <div className="relative w-full min-w-0 flex-1 sm:min-w-52">
            <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              className="input pe-9 h-9 text-sm"
              placeholder={t('البحث برقم الدخول أو المرجع أو وصف الحمولة...')}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
          {yard.hasChoice && (
            <YardSelect
              label={t('الساحة')}
              value={yard.yardId}
              onChange={(id) => {
                yard.onChange(id)
                setPage(1)
              }}
              allowEmpty
              emptyLabel={t('كل الساحات')}
              className={selectClassName}
            />
          )}
          <ClientSelect
            activity="yards"
            value={clientId}
            onChange={(id) => {
              setClientId(id)
              setPage(1)
            }}
            allowEmpty
            emptyLabel={t('كل العملاء')}
            activeOnly={false}
            className={`${selectClassName} w-full min-w-0 sm:w-auto`}
          />
          {tab === 'all' && (
            <select
              className={`${selectClassName} w-full min-w-0 sm:w-auto`}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="">{t('كل الحالات')}</option>
              {(['active', 'reserved', 'exited', 'cancelled'] as YardEntryStatus[]).map(
                (status) => (
                  <option key={status} value={status}>
                    {t(ENTRY_STATUS_LABELS[status])}
                  </option>
                )
              )}
            </select>
          )}
          <select
            className={`${selectClassName} w-full min-w-0 sm:w-auto`}
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="">{t('كل الأنواع')}</option>
            {ENTRY_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(ENTRY_TYPE_LABELS[type])}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('رقم الدخول')}</th>
                {yard.spansYards && <th className="table-header-cell">{t('الساحة')}</th>}
                <th className="table-header-cell">{t('الحاوية / الحمولة')}</th>
                <th className="table-header-cell">{t('الشحنة')}</th>
                <th className="table-header-cell">{t('العميل')}</th>
                <th className="table-header-cell">{t('وقت الدخول')}</th>
                <th className="table-header-cell">{t('الموقع')}</th>
                <th className="table-header-cell">{t('المدة')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={columns} />
              ) : entries.length === 0 ? (
                <EmptyState
                  title={t('لا توجد سجلات')}
                  description={t('سجّل أول عملية دخول للبدء')}
                  icon={ClipboardList}
                  colSpan={columns}
                  action={{
                    label: t('تسجيل دخول'),
                    onClick: () => navigate('/yard-entries/new'),
                  }}
                />
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className="table-row">
                    <td className="table-cell font-mono font-medium" dir="ltr">
                      {entry.entry_number}
                    </td>
                    {yard.spansYards && <td className="table-cell text-slate-600">{getEntryYardName(entry)}</td>}
                    <td className="table-cell text-slate-600 max-w-[160px] truncate">
                      {getEntryCargoLabel(entry)}
                      {getEntryContainerNote(entry) && <span className="block truncate text-xs text-slate-500">{getEntryContainerNote(entry)}</span>}
                    </td>
                    <td className="table-cell text-slate-600">
                      {entry.shipment?.shipment_number ||
                        entry.shipment?.transaction_number ||
                        (entry.shipment_id ? `#${entry.shipment_id}` : '—')}
                    </td>
                    <td className="table-cell text-slate-600">
                      {entry.client?.name_ar ?? entry.client?.name ?? '—'}
                    </td>
                    <td className="table-cell text-sm text-slate-600" dir="ltr">
                      {formatYardDateTime(entry.entered_at)}
                    </td>
                    <td className="table-cell font-mono text-sm text-slate-600" dir="ltr">
                      {getEntrySlot(entry)?.slot_code ?? '—'}
                    </td>
                    <td className="table-cell text-sm text-slate-600">
                      {formatYardStayDuration(entry.entered_at, entry.exit?.exited_at)}
                    </td>
                    <td className="table-cell">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          ENTRY_STATUS_COLORS[entry.status as YardEntryStatus]
                        }`}
                      >
                        {t(ENTRY_STATUS_LABELS[entry.status as YardEntryStatus])}
                      </span>
                      {entry.status === 'active' && entry.exit_state && (
                        <ExitStateBadge state={entry.exit_state} className="ms-1" />
                      )}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="yard-entries.show">
                          <Link to={`/yard-entries/${entry.id}`}>
                            <button
                              type="button"
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                              title={t('عرض')}
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        {entry.status === 'active' && !entry.exit_state && (
                          <Can permission="yard-exits.store">
                            <Link to={`/yards/outbound/${entry.id}`}>
                              <button
                                type="button"
                                className="p-1.5 text-amber-700 hover:bg-amber-50 rounded-md transition-colors"
                                title={t('تسجيل خروج')}
                              >
                                <LogOut className="h-4 w-4" />
                              </button>
                            </Link>
                          </Can>
                        )}
                        <Can permission="yard-entries.destroy">
                          <button
                            type="button"
                            onClick={() => handleDelete(entry.id, entry.entry_number, entry.yard_id)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            title={t('حذف')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </Can>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && entries.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
