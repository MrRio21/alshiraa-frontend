import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Download, Search, RotateCcw, AlertCircle } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { useShipments, useDeleteShipment } from '../hooks/useShipments'
import { ShipmentTable } from './ShipmentTable'
import { ShipmentStatsCards } from './ShipmentStatsCards'
import { getPaginatedItems, getPageCount, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { Can } from '@/components/shared/Can'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useClients } from '@/features/clients/hooks/useClients'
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

const STAGES: ShipmentStage[] = [
  'operation',
  'entry',
  'follow_up',
  'transport',
  'yard',
  'closure',
  'closed',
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

export function ShipmentsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const debouncedSearch = useDebouncedValue(filters.search, 400)

  const { data, isLoading, isError, error, refetch } = useShipments({
    page,
    per_page: 10,
    search: debouncedSearch || undefined,
    sort_by: 'transaction_date',
    sort_dir: 'desc',
  })
  const { mutate: deleteShipment } = useDeleteShipment()
  const { data: clientsData } = useClients({ per_page: 100 })
  const clients = getPaginatedItems(clientsData)

  const shipments = getPaginatedItems(data)
  const pageCount = getPageCount(data)
  const total = getTotalCount(data)

  const visibleShipments = useMemo(() => {
    return shipments.filter((s) => {
      if (filters.operation_type && s.operation_type !== filters.operation_type) return false
      if (filters.shipment_mode && s.shipment_mode !== filters.shipment_mode) return false
      if (filters.current_stage && s.current_stage !== filters.current_stage) return false
      if (filters.cargo_form && s.cargo_form !== filters.cargo_form) return false
      if (filters.client_id && String(s.client_id) !== filters.client_id) return false
      return true
    })
  }, [shipments, filters])

  const activeFiltersCount = Object.entries(filters).filter(
    ([key, value]) => key !== 'search' && Boolean(value)
  ).length

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS)
    setPage(1)
  }

  if (isError) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className="h-12 w-12 text-red-500" />
        <p className="font-medium text-red-600">حدث خطأ في تحميل البيانات</p>
        <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
        <Button type="button" onClick={() => refetch()} className="btn-primary">
          <RotateCcw className="mr-2 h-4 w-4" />
          إعادة المحاولة
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">إدارة الشحنات</h1>
          <p className="text-slate-500 text-sm mt-0.5">عدد النتائج: {total} سجل</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="btn-secondary btn-sm">
            <Download className="w-4 h-4" />
            تصدير
          </button>
          <Can permission="shipments.store">
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/shipments/create')}
            >
              <Plus className="w-4 h-4" />
              إضافة شحنة جديدة
            </button>
          </Can>
        </div>
      </div>

      <ShipmentStatsCards shipments={visibleShipments} totalCount={total} />

      <div className="card px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              className="input pr-10"
              placeholder="بحث..."
              value={filters.search}
              onChange={(e) => {
                setFilters((f) => ({ ...f, search: e.target.value }))
                setPage(1)
              }}
            />
          </div>

          <select
            value={filters.operation_type}
            onChange={(e) => {
              setFilters((f) => ({ ...f, operation_type: e.target.value }))
              setPage(1)
            }}
            className="input w-[150px]"
          >
            <option value="">نوع المعاملة</option>
            {OPERATION_TYPES.map((t) => (
              <option key={t} value={t}>
                {OPERATION_TYPE_LABELS[t as OperationType]}
              </option>
            ))}
          </select>

          <select
            value={filters.shipment_mode}
            onChange={(e) => {
              setFilters((f) => ({ ...f, shipment_mode: e.target.value }))
              setPage(1)
            }}
            className="input w-[150px]"
          >
            <option value="">وسيلة الشحن</option>
            {SHIPMENT_MODES.map((m) => (
              <option key={m} value={m}>
                {SHIPMENT_MODE_LABELS[m as ShipmentMode]}
              </option>
            ))}
          </select>

          <select
            value={filters.current_stage}
            onChange={(e) => {
              setFilters((f) => ({ ...f, current_stage: e.target.value }))
              setPage(1)
            }}
            className="input w-[150px]"
          >
            <option value="">المرحلة</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            value={filters.cargo_form}
            onChange={(e) => {
              setFilters((f) => ({ ...f, cargo_form: e.target.value }))
              setPage(1)
            }}
            className="input w-[150px]"
          >
            <option value="">شكل الحمولة</option>
            {CARGO_FORMS.map((c) => (
              <option key={c} value={c}>
                {CARGO_FORM_LABELS[c as CargoForm]}
              </option>
            ))}
          </select>

          <select
            value={filters.client_id}
            onChange={(e) => {
              setFilters((f) => ({ ...f, client_id: e.target.value }))
              setPage(1)
            }}
            className="input w-[180px]"
          >
            <option value="">العميل</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_ar || c.name}
              </option>
            ))}
          </select>

          {activeFiltersCount > 0 && (
            <button type="button" className="btn-ghost btn-sm" onClick={resetFilters}>
              إعادة ضبط
              <span className="mr-1 text-xs text-navy-700">{activeFiltersCount} فلتر نشط</span>
            </button>
          )}
        </div>
      </div>

      <ShipmentTable
        data={visibleShipments}
        isLoading={isLoading}
        pageCount={pageCount}
        currentPage={page}
        onView={(id) => navigate(`/shipments/${id}`)}
        onEdit={(id) => navigate(`/shipments/${id}/edit`)}
        onDelete={(id) => {
          const row = visibleShipments.find((s) => s.id === id)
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
