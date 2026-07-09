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
import { Ship } from 'lucide-react'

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
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className="w-full text-right" dir="rtl">
          <thead className="table-header">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="table-header-cell">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {isLoading ? (
              <TableSkeleton rows={8} cols={columns.length - 1} />
            ) : table.getRowModel().rows.length === 0 ? (
              <EmptyState
                title="لا توجد شحنات"
                description="ابدأ بإضافة شحنة جديدة لتتبع عمليات التخليص"
                icon={Ship}
                action={onAdd ? { label: 'إضافة شحنة', onClick: onAdd } : undefined}
                colSpan={columns.length}
              />
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="table-row">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="table-cell">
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
