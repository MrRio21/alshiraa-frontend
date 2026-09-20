import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Download, Search, RotateCcw, AlertCircle, Filter, X } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useShipments, useDeleteShipment } from '../hooks/useShipments'
import { ShipmentTable } from './ShipmentTable'
import { ShipmentStatsCards } from './ShipmentStatsCards'
import { getPaginatedItems, getPageCount, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { Can } from '@/components/shared/Can'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useResourceOptions } from '@/lib/resourceOptions'
import {
  CARGO_FORM_LABELS,
  CARGO_FORMS,
  OPERATION_TYPE_LABELS,
  OPERATION_TYPES,
  SHIPMENT_MODE_LABELS,
  SHIPMENT_MODES,
  STAGE_LABELS,
} from '../utils/shipmentLabels'
import type { CargoForm, OperationType, ShipmentMode, ShipmentStage } from '../types/shipment.type'
import { formatShipmentNumber } from '../utils/shipmentLabels'
import { t, useI18nLanguage } from '@/i18n/t'

const STAGES: ShipmentStage[] = [
  'operation',
  'entry',
  'follow_up',
  'transport',
  'yard',
  'closure',
  'closed',
  'settled',
  'cancelled',
]

const EMPTY_FILTERS = {
  search: '',
  operation_type: '',
  shipment_mode: '',
  current_stage: '',
  cargo_form: '',
  client_id: '',
}

const FILTER_SELECT_CLASS = 'input min-w-0 py-2 lg:w-[150px]'

export function ShipmentsPage() {
  const language = useI18nLanguage()
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const debouncedSearch = useDebouncedValue(filters.search, 400)

  const listParams = useMemo(
    () => ({
      page,
      per_page: 10,
      search: debouncedSearch || undefined,
      operation_type: (filters.operation_type || undefined) as OperationType | undefined,
      shipment_mode: (filters.shipment_mode || undefined) as ShipmentMode | undefined,
      current_stage: (filters.current_stage || undefined) as ShipmentStage | undefined,
      cargo_form: (filters.cargo_form || undefined) as CargoForm | undefined,
      client_id: filters.client_id ? Number(filters.client_id) : undefined,
      sort_by: 'transaction_date',
      sort_dir: 'desc' as const,
    }),
    [page, debouncedSearch, filters]
  )

  const { data, isLoading, isError, error, refetch } = useShipments(listParams)
  const { mutate: deleteShipment } = useDeleteShipment()
  const { data: clients } = useResourceOptions('clients')
  const clientOptions = clients ?? []

  const shipments = getPaginatedItems(data)
  const pageCount = getPageCount(data)
  const total = getTotalCount(data)

  const activeFilterChips = useMemo(() => {
    const chips: { key: keyof typeof EMPTY_FILTERS; label: string }[] = []
    if (filters.operation_type) {
      chips.push({
        key: 'operation_type',
        label: t(OPERATION_TYPE_LABELS[filters.operation_type as OperationType]) ?? filters.operation_type,
      })
    }
    if (filters.shipment_mode) {
      chips.push({
        key: 'shipment_mode',
        label: t(SHIPMENT_MODE_LABELS[filters.shipment_mode as ShipmentMode]) ?? filters.shipment_mode,
      })
    }
    if (filters.current_stage) {
      chips.push({
        key: 'current_stage',
        label: t(STAGE_LABELS[filters.current_stage as ShipmentStage]) ?? filters.current_stage,
      })
    }
    if (filters.cargo_form) {
      chips.push({
        key: 'cargo_form',
        label: t(CARGO_FORM_LABELS[filters.cargo_form as CargoForm]) ?? filters.cargo_form,
      })
    }
    if (filters.client_id) {
      const client = clientOptions.find((item) => String(item.id) === filters.client_id)
      chips.push({
        key: 'client_id',
        label: client?.name || t('عميل محدد'),
      })
    }
    return chips
  }, [clientOptions, filters.cargo_form, filters.client_id, filters.current_stage, filters.operation_type, filters.shipment_mode, language])

  const activeFiltersCount = activeFilterChips.length

  const patchFilter = (key: keyof typeof EMPTY_FILTERS, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }))
    setPage(1)
  }

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS)
    setPage(1)
  }

  if (isError) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className="h-12 w-12 text-red-500" />
        <p className="font-medium text-red-600">{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
        <Button type="button" onClick={() => refetch()} className="btn-primary">
          <RotateCcw className="me-2 h-4 w-4" />
          
          {t('إعادة المحاولة')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="list-page-header">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-800">{t('إدارة الشحنات')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('عدد النتائج:')} {total}  {t('سجل')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-secondary btn-sm">
            <Download className="w-4 h-4" />
            
            {t('تصدير')}
          </button>
          <Can permission="shipments.store">
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/shipments/create')}
            >
              <Plus className="w-4 h-4" />
              
              {t('إضافة شحنة جديدة')}
            </button>
          </Can>
        </div>
      </div>

      <ShipmentStatsCards shipments={shipments} totalCount={total} />

      <div className="card space-y-2 px-3 py-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center lg:gap-3">
          <div className="flex w-full items-center gap-2 lg:min-w-[18rem] lg:max-w-md lg:flex-1">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pe-10"
                placeholder={t('بحث...')}
                value={filters.search}
                onChange={(e) => patchFilter('search', e.target.value)}
              />
            </div>
            <button
              type="button"
              className={cn(
                'btn-secondary btn-sm h-[42px] shrink-0 px-3 lg:hidden',
                filtersOpen && 'border-navy-200 bg-navy-50 text-navy-800'
              )}
              aria-expanded={filtersOpen}
              aria-controls="shipment-filters-panel"
              onClick={() => setFiltersOpen((open) => !open)}
            >
              <Filter className="h-4 w-4" />
              
              {t('فلاتر')}
              {activeFiltersCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1B4F9C] px-1.5 text-[10px] font-semibold text-white">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>

          {!filtersOpen && activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 lg:hidden">
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  className="inline-flex max-w-full items-center gap-1 rounded-full bg-navy-50 px-2.5 py-1 text-[11px] font-medium text-navy-800"
                  onClick={() => patchFilter(chip.key, '')}
                >
                  <span className="truncate">{t(chip.label)}</span>
                  <X className="h-3 w-3 shrink-0" />
                </button>
              ))}
              <button type="button" className="btn-ghost btn-sm px-2 text-xs" onClick={resetFilters}>
                
                {t('مسح الكل')}
              </button>
            </div>
          )}

          <div
            id="shipment-filters-panel"
            className={cn(
              'grid w-full grid-cols-2 gap-2 lg:contents',
              !filtersOpen && 'max-lg:hidden'
            )}
          >
            <select
              value={filters.operation_type}
              onChange={(e) => patchFilter('operation_type', e.target.value)}
              className={FILTER_SELECT_CLASS}
            >
              <option value="">{t('نوع المعاملة')}</option>
              {OPERATION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(OPERATION_TYPE_LABELS[type as OperationType])}
                </option>
              ))}
            </select>

            <select
              value={filters.shipment_mode}
              onChange={(e) => patchFilter('shipment_mode', e.target.value)}
              className={FILTER_SELECT_CLASS}
            >
              <option value="">{t('وسيلة الشحن')}</option>
              {SHIPMENT_MODES.map((m) => (
                <option key={m} value={m}>
                  {t(SHIPMENT_MODE_LABELS[m as ShipmentMode])}
                </option>
              ))}
            </select>

            <select
              value={filters.current_stage}
              onChange={(e) => patchFilter('current_stage', e.target.value)}
              className={FILTER_SELECT_CLASS}
            >
              <option value="">{t('المرحلة')}</option>
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {t(STAGE_LABELS[s])}
                </option>
              ))}
            </select>

            <select
              value={filters.cargo_form}
              onChange={(e) => patchFilter('cargo_form', e.target.value)}
              className={FILTER_SELECT_CLASS}
            >
              <option value="">{t('شكل الحمولة')}</option>
              {CARGO_FORMS.map((c) => (
                <option key={c} value={c}>
                  {t(CARGO_FORM_LABELS[c as CargoForm])}
                </option>
              ))}
            </select>

            <select
              value={filters.client_id}
              onChange={(e) => patchFilter('client_id', e.target.value)}
              className={cn(FILTER_SELECT_CLASS, 'col-span-2 lg:w-[180px]')}
            >
              <option value="">{t('العميل')}</option>
              {clientOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {activeFiltersCount > 0 && (
              <button type="button" className="btn-ghost btn-sm col-span-2 justify-self-start lg:col-auto" onClick={resetFilters}>
                
                {t('إعادة ضبط')}
                <span className="me-1 text-xs text-navy-700">{activeFiltersCount}  {t('فلتر نشط')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <ShipmentTable
        data={shipments}
        isLoading={isLoading}
        pageCount={pageCount}
        currentPage={page}
        onView={(id) => navigate(`/shipments/${id}`)}
        onEdit={(id) => navigate(`/shipments/${id}/edit`)}
        onDelete={(id) => {
          const row = shipments.find((s) => s.id === id)
          if (
            confirm(
              `هل أنت متأكد من حذف هذه الشحنة؟${row ? ` (${formatShipmentNumber(row)})` : ''}`
            )
          ) {
            deleteShipment(id)
          }
        }}
        onAdd={() => navigate('/shipments/create')}
      />

      {!isLoading && shipments.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
