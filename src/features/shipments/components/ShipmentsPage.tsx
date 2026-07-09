import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Download, Search, RotateCcw, AlertCircle } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { useShipments } from '../hooks/useShipments'
import { useDeleteShipment } from '../hooks/useDeleteShipment'
import { ShipmentTable } from './ShipmentTable'
import { ShipmentStatsCards } from './ShipmentStatsCards'
import { getPaginatedItems, getPageCount, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { useClients } from '@/features/clients/hooks/useClients'
import { useShipmentStatuses } from '@/features/master-data/hooks/useShipmentStatuses'
import type { ShipmentFilterParams } from '../types/shipment.type'
import { TransactionType, CargoType, ShipmentType, ShipmentWorkflowStatus } from '../types/shipment.type'

const EMPTY_FILTERS = {
  search: '',
  transaction_type: '',
  shipment_type: '',
  shipment_status: '',
  cargo_type: '',
  shipment_status_id: '',
  client_id: '',
}

export function ShipmentsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState(EMPTY_FILTERS)

  const queryParams: ShipmentFilterParams = {
    page,
    per_page: 10,
    search: filters.search || undefined,
    transaction_type: filters.transaction_type
      ? (Number(filters.transaction_type) as TransactionType)
      : undefined,
    shipment_type: filters.shipment_type
      ? (Number(filters.shipment_type) as ShipmentType)
      : undefined,
    shipment_status: filters.shipment_status
      ? (Number(filters.shipment_status) as ShipmentWorkflowStatus)
      : undefined,
    cargo_type: filters.cargo_type ? (Number(filters.cargo_type) as CargoType) : undefined,
    shipment_status_id: filters.shipment_status_id
      ? Number(filters.shipment_status_id)
      : undefined,
    client_id: filters.client_id ? Number(filters.client_id) : undefined,
  }

  const { data, isLoading, isError, error, refetch } = useShipments(queryParams)
  const { mutate: deleteShipment } = useDeleteShipment()

  const listParams = { per_page: 100 }
  const { data: clientsData } = useClients(listParams)
  const { data: statusesData } = useShipmentStatuses(listParams)

  const shipments = getPaginatedItems(data)
  const pageCount = getPageCount(data)
  const total = getTotalCount(data)

  const activeFiltersCount = Object.values(filters).filter(Boolean).length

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
          <button
            type="button"
            className="btn-primary"
            onClick={() => navigate('/shipments/create')}
          >
            <Plus className="w-4 h-4" />
            إضافة شحنة جديدة
          </button>
        </div>
      </div>

      <ShipmentStatsCards shipments={shipments} totalCount={total} />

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
            value={filters.transaction_type}
            onChange={(e) => {
              setFilters((f) => ({ ...f, transaction_type: e.target.value }))
              setPage(1)
            }}
            className="input w-[150px]"
          >
            <option value="">نوع المعاملة</option>
            <option value="0">استيراد</option>
            <option value="1">تصدير</option>
            <option value="2">عبور</option>
          </select>

          <select
            value={filters.shipment_type}
            onChange={(e) => {
              setFilters((f) => ({ ...f, shipment_type: e.target.value }))
              setPage(1)
            }}
            className="input w-[150px]"
          >
            <option value="">نوع الشحنة</option>
            <option value="0">ميناء بحري</option>
            <option value="1">حدود برية</option>
            <option value="2">مطار</option>
          </select>

          <select
            value={filters.shipment_status}
            onChange={(e) => {
              setFilters((f) => ({ ...f, shipment_status: e.target.value }))
              setPage(1)
            }}
            className="input w-[150px]"
          >
            <option value="">حالة سير العمل</option>
            <option value="0">مسودة</option>
            <option value="1">مؤكد</option>
            <option value="2">في النقل</option>
            <option value="3">وصل</option>
            <option value="4">مغلق</option>
            <option value="5">ملغى</option>
          </select>

          <select
            value={filters.cargo_type}
            onChange={(e) => {
              setFilters((f) => ({ ...f, cargo_type: e.target.value }))
              setPage(1)
            }}
            className="input w-[150px]"
          >
            <option value="">نوع البضاعة</option>
            <option value="0">عام</option>
            <option value="1">مبرد</option>
            <option value="2">خطير</option>
            <option value="3">FCL</option>
            <option value="4">LCL</option>
          </select>

          <select
            value={filters.shipment_status_id}
            onChange={(e) => {
              setFilters((f) => ({ ...f, shipment_status_id: e.target.value }))
              setPage(1)
            }}
            className="input w-[150px]"
          >
            <option value="">الحالة</option>
            {statusesData?.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_ar}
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
            {clientsData?.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_ar}
              </option>
            ))}
          </select>

          <button type="button" className="btn-secondary btn-sm" onClick={resetFilters}>
            <RotateCcw className="w-4 h-4" />
            إعادة ضبط
          </button>

          {activeFiltersCount > 0 && (
            <span className="badge badge-primary">{activeFiltersCount} فلتر نشط</span>
          )}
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
          if (confirm('هل أنت متأكد من حذف هذه الشحنة؟')) {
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
