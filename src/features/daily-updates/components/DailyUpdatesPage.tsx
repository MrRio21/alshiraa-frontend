import { useMemo, useState } from 'react'
import axios from 'axios'
import {
  ClipboardList,
  Plus,
  Download,
  Search,
  Filter,
  RotateCcw,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useDailyUpdates } from '../hooks/useDailyUpdates'
import { useExportDailyUpdates } from '../hooks/useExportDailyUpdates'
import { DailyUpdateTable } from './DailyUpdateTable'
import {
  DailyUpdateFiltersPanel,
} from './DailyUpdateFiltersPanel'
import { countActiveFilters } from '../utils/dailyUpdateConstants'
import { DailyUpdateFormDialog } from './DailyUpdateFormDialog'
import { DailyUpdateHistorySheet } from './DailyUpdateHistorySheet'
import { DailyUpdateShareDialog } from './DailyUpdateShareDialog'
import type {
  DailyUpdateDashboardItem,
  DailyUpdateFilterState,
  DailyUpdateListParams,
} from '../types/dailyUpdate.type'
import { EMPTY_DAILY_UPDATE_FILTERS } from '../types/dailyUpdate.type'
import { t } from '@/i18n/t'

function buildListParams(
  search: string,
  filters: DailyUpdateFilterState,
  page: number,
  perPage: number,
  sortBy: string,
  sortDir: 'asc' | 'desc'
): DailyUpdateListParams {
  return {
    page,
    per_page: perPage,
    search: search || undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
    client_id: filters.client_id ? Number(filters.client_id) : undefined,
    sub_client_id: filters.sub_client_id ? Number(filters.sub_client_id) : undefined,
    clearance_status_id: filters.clearance_status_id
      ? Number(filters.clearance_status_id)
      : undefined,
    vessel_status_id: filters.vessel_status_id ? Number(filters.vessel_status_id) : undefined,
    port_of_entry_id: filters.port_of_entry_id
      ? Number(filters.port_of_entry_id)
      : undefined,
    customs_payment_status: filters.customs_payment_status
      ? Number(filters.customs_payment_status)
      : undefined,
    delivery_order_status: filters.delivery_order_status
      ? Number(filters.delivery_order_status)
      : undefined,
    has_ground_rent:
      filters.has_ground_rent === 'true'
        ? true
        : filters.has_ground_rent === 'false'
          ? false
          : undefined,
    update_date_from: filters.update_date_from || undefined,
    update_date_to: filters.update_date_to || undefined,
    created_by: filters.created_by ? Number(filters.created_by) : undefined,
  }
}

export default function DailyUpdatesPage() {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [searchInput, setSearchInput] = useState('')
  const debouncedSearch = useDebouncedValue(searchInput, 450)

  const [sortBy, setSortBy] = useState('update_date')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [filtersOpen, setFiltersOpen] = useState(false)
  const [draftFilters, setDraftFilters] =
    useState<DailyUpdateFilterState>(EMPTY_DAILY_UPDATE_FILTERS)
  const [appliedFilters, setAppliedFilters] =
    useState<DailyUpdateFilterState>(EMPTY_DAILY_UPDATE_FILTERS)

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  const [selectedRow, setSelectedRow] = useState<DailyUpdateDashboardItem | null>(null)

  const [historyOpen, setHistoryOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [shareChannel, setShareChannel] = useState<'whatsapp' | 'email'>('whatsapp')

  const listParams = useMemo(
    () =>
      buildListParams(
        debouncedSearch,
        appliedFilters,
        page,
        perPage,
        sortBy,
        sortDir
      ),
    [debouncedSearch, appliedFilters, page, perPage, sortBy, sortDir]
  )

  const { data, isLoading, isError, error, refetch } = useDailyUpdates(listParams)
  const exportMutation = useExportDailyUpdates()

  const rows = getPaginatedItems(data)
  const total = getTotalCount(data)
  const activeFiltersCount = countActiveFilters(appliedFilters)
  const hasActiveQuery = Boolean(debouncedSearch) || activeFiltersCount > 0

  const displayedCount = data?.meta?.to != null && data?.meta?.from != null
    ? data.meta.to - data.meta.from + 1
    : rows.length

  const isForbidden = axios.isAxiosError(error) && error.response?.status === 403

  const handleSortChange = (column: string, dir: 'asc' | 'desc') => {
    setSortBy(column)
    setSortDir(dir)
    setPage(1)
  }

  const handleApplyFilters = () => {
    setAppliedFilters(draftFilters)
    setPage(1)
  }

  const handleClearFilters = () => {
    setDraftFilters(EMPTY_DAILY_UPDATE_FILTERS)
    setAppliedFilters(EMPTY_DAILY_UPDATE_FILTERS)
    setPage(1)
  }

  const openCreate = () => {
    setFormMode('create')
    setSelectedRow(null)
    setFormOpen(true)
  }

  const openEdit = (row: DailyUpdateDashboardItem) => {
    setFormMode('edit')
    setSelectedRow(row)
    setFormOpen(true)
  }

  const openHistory = (row: DailyUpdateDashboardItem) => {
    setSelectedRow(row)
    setHistoryOpen(true)
  }

  const openShare = (row: DailyUpdateDashboardItem, channel: 'whatsapp' | 'email') => {
    setSelectedRow(row)
    setShareChannel(channel)
    setShareOpen(true)
  }

  if (isError) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className="h-12 w-12 text-red-500" />
        <p className="font-medium text-red-600">
          {isForbidden
            ? t('ليس لديك صلاحية لعرض التحديثات اليومية')
            : t('حدث خطأ في تحميل البيانات')}
        </p>
        {!isForbidden && (
          <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
        )}
        <button type="button" onClick={() => refetch()} className="btn-primary">
          <RotateCcw className="h-4 w-4" />
          
          {t('إعادة المحاولة')}
        </button>
      </div>
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B4F9C]/10">
            <ClipboardList className="h-5 w-5 text-[#1B4F9C]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('التحديث اليومي')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              
              {t('متابعة آخر حالة تشغيلية لكل شحنة')}
            </p>
            {!isLoading && (
              <p className="mt-1 text-xs text-slate-400">
                
                {t('عرض')} {displayedCount}  {t('من')} {total}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary btn-sm"
            disabled={exportMutation.isPending}
            onClick={() => exportMutation.mutate(listParams)}
          >
            {exportMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            
            {t('تصدير Excel')}
          </button>
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            
            {t('إضافة تحديث يومي')}
          </button>
        </div>
      </div>

      <div className="card px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[280px] flex-1">
            <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pe-10"
              placeholder={t('بحث برقم البيان أو المعاملة أو البوليصة أو اسم العميل...')}
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
                setPage(1)
              }}
            />
          </div>

          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <Filter className="h-4 w-4" />
            
            {t('الفلاتر')}
            {activeFiltersCount > 0 && (
              <span className="me-1 rounded-full bg-[#1B4F9C] px-1.5 py-0.5 text-xs text-white">
                {activeFiltersCount}
              </span>
            )}
          </button>

          <select
            className="input w-[100px]"
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value))
              setPage(1)
            }}
          >
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      <DailyUpdateFiltersPanel
        open={filtersOpen}
        draft={draftFilters}
        applied={appliedFilters}
        onDraftChange={setDraftFilters}
        onApply={handleApplyFilters}
        onClear={handleClearFilters}
      />

      <DailyUpdateTable
        data={rows}
        isLoading={isLoading}
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={handleSortChange}
        onEdit={openEdit}
        onHistory={openHistory}
        onShareWhatsApp={(row) => openShare(row, 'whatsapp')}
        onShareEmail={(row) => openShare(row, 'email')}
        onAdd={openCreate}
        hasActiveFilters={hasActiveQuery}
      />

      {!isLoading && rows.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}

      <DailyUpdateFormDialog
        open={formOpen}
        mode={formMode}
        dashboardRow={selectedRow}
        onClose={() => setFormOpen(false)}
      />

      <DailyUpdateHistorySheet
        open={historyOpen}
        row={selectedRow}
        onClose={() => setHistoryOpen(false)}
      />

      <DailyUpdateShareDialog
        open={shareOpen}
        channel={shareChannel}
        row={selectedRow}
        onClose={() => setShareOpen(false)}
      />
    </div>
  )
}
