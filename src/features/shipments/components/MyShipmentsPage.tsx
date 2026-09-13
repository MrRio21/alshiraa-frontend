import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
} from '@tanstack/react-table'
import { AlertCircle, Inbox, RotateCcw, Search } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { columnMetaClass } from '@/components/shared/listTableVisibility'
import { cn } from '@/lib/utils'
import { getPaginatedItems, getPageCount } from '@/lib/normalizePagination'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useMyShipments } from '../hooks/useShipments'
import { useMyShipmentColumns } from '../hooks/useMyShipmentColumns'
import { SHIPMENT_MODE_LABELS, SHIPMENT_MODES } from '../utils/shipmentLabels'
import type { MyShipmentBucket, ShipmentMode } from '../types/shipment.type'
import type { MyShipmentListTab } from '../utils/shipmentWorkflow'
import { t } from '@/i18n/t'

const TABS: { id: MyShipmentListTab; bucket: MyShipmentBucket; label: string; empty: string }[] = [
  { id: 'active', bucket: 'active', label: 'النشطة', empty: 'لا توجد معاملات نشطة مسندة إليك' },
  { id: 'transport', bucket: 'transport', label: 'في النقل', empty: 'لا توجد معاملات لك في مرحلة النقل' },
  { id: 'completed', bucket: 'completed', label: 'المكتملة', empty: 'لا توجد معاملات مكتملة' },
]

function parseTab(value: string | null): MyShipmentListTab {
  if (value === 'transport' || value === 'completed') return value
  return 'active'
}

export function MyShipmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = parseTab(searchParams.get('tab'))
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1)
  const search = searchParams.get('search') ?? ''
  const shipmentMode = (searchParams.get('shipment_mode') ?? '') as ShipmentMode | ''
  const debouncedSearch = useDebouncedValue(search, 400)
  const currentTab = TABS.find((item) => item.id === tab) ?? TABS[0]

  const params = useMemo(
    () => ({
      bucket: currentTab.bucket,
      page,
      per_page: 10,
      search: debouncedSearch || undefined,
      shipment_mode: (shipmentMode || undefined) as ShipmentMode | undefined,
      sort_by: 'id',
      sort_dir: 'desc' as const,
    }),
    [currentTab.bucket, debouncedSearch, page, shipmentMode]
  )

  const { data, isLoading, isError, error, refetch } = useMyShipments(params)
  const shipments = getPaginatedItems(data)
  const pageCount = getPageCount(data)
  const columns = useMyShipmentColumns(tab)

  const table = useReactTable({
    data: shipments,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount,
    state: {
      pagination: {
        pageIndex: page - 1,
        pageSize: 10,
      },
    },
  })

  const setTab = (next: MyShipmentListTab) => {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('tab', next)
    nextParams.set('page', '1')
    setSearchParams(nextParams)
  }

  const updateParam = (key: string, value: string) => {
    const nextParams = new URLSearchParams(searchParams)
    if (value) nextParams.set(key, value)
    else nextParams.delete(key)
    nextParams.set('page', '1')
    if (!nextParams.get('tab')) nextParams.set('tab', tab)
    setSearchParams(nextParams)
  }

  const setPage = (nextPage: number) => {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('tab', tab)
    nextParams.set('page', String(nextPage))
    setSearchParams(nextParams)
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
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('معاملاتي')}</h1>
          {/* <p className="text-slate-500 text-sm mt-0.5">
            المعاملات المعيّنة إليك حسب التبويب الحالي — النشطة، في النقل، والمكتملة
          </p> */}
        {data?.bucket && (
          <p className="mt-1 text-xs text-slate-400">  {data.bucket}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((item) => {
          const count = data?.counts?.[item.bucket]
          const active = item.id === tab
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'border-navy-700 text-navy-700'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {t(item.label)}
              {typeof count === 'number' ? (
                <span className="me-1 text-xs text-slate-400">({count})</span>
              ) : null}
            </button>
          )
        })}
      </div>

      <div className="card px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="list-filter-search">
            <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              className="input pe-10"
              placeholder={t('البحث برقم المعاملة أو البوليصة أو اسم العميل')}
              value={search}
              onChange={(e) => updateParam('search', e.target.value)}
            />
          </div>

          <select
            value={shipmentMode}
            onChange={(e) => updateParam('shipment_mode', e.target.value)}
            className="input w-full min-w-0 sm:w-[150px]"
          >
            <option value="">{t('وسيلة الشحن')}</option>
            {SHIPMENT_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {t(SHIPMENT_MODE_LABELS[mode])}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="table-sticky-actions w-full text-start">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-slate-200 bg-slate-50/80">
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className={cn(
                        'whitespace-nowrap px-3 py-2.5 text-xs font-semibold text-slate-600',
                        columnMetaClass(header.column)
                      )}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {isLoading ? (
                <TableSkeleton rows={8} cols={columns.length - 1} />
              ) : table.getRowModel().rows.length === 0 ? (
                <EmptyState
                  title={currentTab.empty}
                  description={t('ستظهر هنا المعاملات حسب التبويب المفتوح فقط.')}
                  icon={Inbox}
                  colSpan={columns.length}
                />
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="bg-white transition-colors hover:bg-slate-50/70">
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={cn(
                          'whitespace-nowrap px-3 py-2.5 text-sm text-slate-700 align-middle',
                          columnMetaClass(cell.column)
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && shipments.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
