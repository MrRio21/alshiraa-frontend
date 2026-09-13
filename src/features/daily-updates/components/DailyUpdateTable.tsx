import {
  useReactTable,
  getCoreRowModel,
  flexRender,
} from '@tanstack/react-table'
import type { DailyUpdateDashboardItem } from '../types/dailyUpdate.type'
import { useDailyUpdateColumns } from '../hooks/useDailyUpdateColumns'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { ClipboardList } from 'lucide-react'
import { t } from '@/i18n/t'

interface DailyUpdateTableProps {
  data: DailyUpdateDashboardItem[]
  isLoading?: boolean
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  onSortChange?: (sortBy: string, sortDir: 'asc' | 'desc') => void
  onEdit?: (row: DailyUpdateDashboardItem) => void
  onHistory?: (row: DailyUpdateDashboardItem) => void
  onShareWhatsApp?: (row: DailyUpdateDashboardItem) => void
  onShareEmail?: (row: DailyUpdateDashboardItem) => void
  onAdd?: () => void
  hasActiveFilters?: boolean
}

export function DailyUpdateTable({
  data,
  isLoading,
  sortBy,
  sortDir,
  onSortChange,
  onEdit,
  onHistory,
  onShareWhatsApp,
  onShareEmail,
  onAdd,
  hasActiveFilters,
}: DailyUpdateTableProps) {
  const columns = useDailyUpdateColumns({
    sortBy,
    sortDir,
    onSortChange,
    onEdit,
    onHistory,
    onShareWhatsApp,
    onShareEmail,
  })

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[2400px] text-start">
          <thead className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-slate-200">
                {headerGroup.headers.map((header) => {
                  const isActions = header.column.id === 'actions'
                  return (
                    <th
                      key={header.id}
                      className={`whitespace-nowrap px-3 py-2.5 text-xs font-semibold text-slate-600 ${
                        isActions
                          ? 'sticky left-0 z-30 bg-slate-50/95 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]'
                          : ''
                      }`}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {isLoading ? (
              <TableSkeleton rows={10} cols={columns.length - 1} />
            ) : table.getRowModel().rows.length === 0 ? (
              <EmptyState
                title={
                  hasActiveFilters
                    ? t('لا توجد تحديثات يومية مطابقة')
                    : t('لم يتم إنشاء تحديثات يومية بعد')
                }
                description={
                  hasActiveFilters
                    ? t('جرّب تعديل معايير البحث أو الفلاتر')
                    : t('ابدأ بإضافة أول تحديث يومي لمتابعة حالة الشحنات')
                }
                icon={ClipboardList}
                action={onAdd ? { label: t('إضافة تحديث يومي'), onClick: onAdd } : undefined}
                colSpan={columns.length}
              />
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="bg-white transition-colors hover:bg-slate-50/70"
                >
                  {row.getVisibleCells().map((cell) => {
                    const isActions = cell.column.id === 'actions'
                    return (
                      <td
                        key={cell.id}
                        className={`whitespace-nowrap px-3 py-2.5 text-sm align-middle text-slate-700 ${
                          isActions
                            ? 'sticky left-0 z-10 bg-white shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)]'
                            : ''
                        }`}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    )
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
