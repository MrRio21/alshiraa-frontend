import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useReactTable, getCoreRowModel, flexRender } from '@tanstack/react-table'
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
import { useAuthStore } from '@/store/authStore'
import { isHttpStatus } from '../../utils/shipmentDetailPresentation'
import { useRepresentativeQueue } from '../../hooks/useRepresentativeQueue'
import { useRepresentativeQueueColumns } from '../../hooks/useRepresentativeQueueColumns'
import {
  canAttachRepresentativeDoInvoice,
  isRepresentativeDepartmentOnlyUser,
  REPRESENTATIVE_QUEUE_PAGE_LABEL,
} from '../../utils/representativeQueue'
import type { RepresentativeStatusFilter } from '../../types/shipment.type'
import { t } from '@/i18n/t'

const PER_PAGE = 15

const TABS: {
  id: RepresentativeStatusFilter
  label: string
  description: string
  empty: string
}[] = [
  {
    id: 'pending',
    label: 'النشطة',
    description: 'شحنات الحاويات البحرية من لحظة إنشائها (تشغيل أو إدخال أو متابعة) التي ما زال مطلوب تحديث إذن التسليم أو صورة رجوع الحاوية عليها.',
    empty: 'لا توجد أذونات تسليم تحتاج إجراء حاليًا.',
  },
  {
    id: 'completed',
    label: 'مكتملة',
    description: 'أذونات التسليم المربوطة والتي لها صورة رجوع حاوية.',
    empty: 'لا توجد أذونات تسليم مكتملة.',
  },
]

function parseTab(value: string | null): RepresentativeStatusFilter {
  return value === 'completed' ? 'completed' : 'pending'
}

export function RepresentativeQueuePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = parseTab(searchParams.get('tab'))
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1)
  const search = searchParams.get('search') ?? ''
  const debouncedSearch = useDebouncedValue(search, 400)
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canAttachInvoice = canAttachRepresentativeDoInvoice(hasPermission)
  const ownAssignmentsOnly = isRepresentativeDepartmentOnlyUser(user)
  const currentTab = TABS.find((item) => item.id === tab) ?? TABS[0]
  const description = ownAssignmentsOnly
    ? currentTab.id === 'completed'
      ? 'معاملات موانئ نطاقك، والمعاملات المسندة إليك، التي اكتمل إذن تسليمها وصورة رجوع الحاوية.'
      : 'كل معاملات موانئ نطاق عملك، وأي معاملة مسندة إليك. تبقى هنا ما دام إذن التسليم أو صورة رجوع الحاوية ناقصًا.'
    : currentTab.description
  const emptyTitle = ownAssignmentsOnly
    ? currentTab.id === 'completed'
      ? 'لا توجد معاملات مكتملة في نطاقك.'
      : 'لا توجد معاملات في نطاقك تحتاج إجراء حاليًا.'
    : currentTab.empty

  const params = useMemo(
    () => ({
      representative_status: currentTab.id,
      page,
      per_page: PER_PAGE,
      search: debouncedSearch || undefined,
    }),
    [currentTab.id, debouncedSearch, page]
  )

  const { data, isLoading, isError, error, refetch } = useRepresentativeQueue(params)
  const shipments = getPaginatedItems(data)
  const pageCount = getPageCount(data)
  const columns = useRepresentativeQueueColumns(canAttachInvoice)

  const table = useReactTable({
    data: shipments,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount,
    state: {
      pagination: {
        pageIndex: page - 1,
        pageSize: PER_PAGE,
      },
    },
  })

  const setTab = (next: RepresentativeStatusFilter) => {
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
    if (search) nextParams.set('search', search)
    else nextParams.delete('search')
    setSearchParams(nextParams)
  }

  if (isError && isHttpStatus(error, 403)) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-3 animate-slide-up">
        <AlertCircle className="h-12 w-12 text-amber-500" />
        <p className="font-medium text-slate-800">{t('ليست لديك صلاحية لعرض أذونات التسليم')}</p>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className="h-12 w-12 text-red-500" />
        <p className="font-medium text-red-600">{t('تعذر تحميل أذونات التسليم')}</p>
        <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
        <Button type="button" onClick={() => refetch()} className="btn-primary">
          <RotateCcw className="me-2 h-4 w-4" />
          
          {t('إعادة المحاولة')}
        </Button>
      </div>
    )
  }

  return (
    <div className="min-w-0 space-y-5 animate-slide-up">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t(REPRESENTATIVE_QUEUE_PAGE_LABEL)}</h1>
        <p className="mt-0.5 text-sm text-slate-500">{t(description)}</p>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((item) => {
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
            </button>
          )
        })}
      </div>

      <div className="card px-4 py-3">
        <div className="list-filter-search max-w-none">
          <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pe-10"
            placeholder={t('البحث برقم البوليصة أو البيان أو المعاملة أو اسم العميل')}
            value={search}
            onChange={(e) => updateParam('search', e.target.value)}
          />
        </div>
      </div>

      <div className="table-container">
        <table className="table-sticky-actions w-full table-fixed text-start">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-slate-200 bg-slate-50/80">
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className={cn(
                        'min-w-0 px-1.5 py-1.5 text-[11px] font-semibold text-slate-600',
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
                  title={t(emptyTitle)}
                  description={t(
                    ownAssignmentsOnly
                      ? 'ستظهر هنا معاملات موانئ نطاقك والمعاملات المسندة إليك، حسب التبويب والبحث الحالي.'
                      : 'ستظهر هنا الشحنات حسب التبويب والبحث الحالي فقط.'
                  )}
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
                          'min-w-0 px-1.5 py-1.5 text-[12px] text-slate-700 align-middle',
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

      {!isLoading && shipments.length > 0 && pageCount > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
