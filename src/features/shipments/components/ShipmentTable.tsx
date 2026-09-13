import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
} from '@tanstack/react-table'
import type { Shipment } from '../types/shipment.type'
import { useShipmentColumns } from '../hooks/useShipmentColumns'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { columnMetaClass } from '@/components/shared/listTableVisibility'
import { cn } from '@/lib/utils'
import { Ship } from 'lucide-react'
import { t } from '@/i18n/t'

interface ShipmentTableProps {
  data: Shipment[]
  isLoading?: boolean
  pageCount: number
  currentPage: number
  onView?: (id: number) => void
  onEdit?: (id: number) => void
  onDelete?: (id: number) => void
  onAdd?: () => void
}

export function ShipmentTable({
  data,
  isLoading,
  pageCount,
  currentPage,
  onView,
  onEdit,
  onDelete,
  onAdd,
}: ShipmentTableProps) {
  const columns = useShipmentColumns({
    page: currentPage,
    pageSize: 10,
    onView,
    onEdit,
    onDelete,
  })

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    pageCount,
    state: {
      pagination: {
        pageIndex: currentPage - 1,
        pageSize: 10,
      },
    },
  })

  return (
    <div className="table-container overflow-hidden">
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
                title={t('لا توجد شحنات')}
                description={t('ابدأ بإضافة شحنة جديدة لتتبع عمليات التخليص')}
                icon={Ship}
                action={onAdd ? { label: t('إضافة شحنة'), onClick: onAdd } : undefined}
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
  )
}
