import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { Shipment } from '../types/shipment.type'
import { ColoredBadge } from '../components/ColoredBadge'
import {
  TRANSACTION_TYPE_COLORS,
  SHIPMENT_TYPE_COLORS,
  PAYMENT_RESPONSIBILITY_COLORS,
} from '../utils/shipmentTableConstants'

interface UseShipmentColumnsOptions {
  page: number
  pageSize?: number
  onView?: (id: number) => void
  onEdit?: (id: number) => void
  onDelete?: (id: number) => void
}

export function useShipmentColumns(options: UseShipmentColumnsOptions) {
  const { page, pageSize = 10, onView, onEdit, onDelete } = options

  return useMemo<ColumnDef<Shipment>[]>(() => {
    const columns: ColumnDef<Shipment>[] = [
      {
        id: 'row_number',
        header: '#',
        cell: ({ row }) => (
          <span className="text-xs text-slate-400">
            {(page - 1) * pageSize + row.index + 1}
          </span>
        ),
      },
      {
        accessorKey: 'transaction_number',
        header: 'رقم العاملة',
        cell: ({ row }) => {
          const label =
            row.original.transaction_number ?? row.original.shipment_number ?? '—'
          return (
            <Link
              to={`/shipments/${row.original.id}`}
              className="mono text-xs font-semibold text-navy-700 hover:text-navy-900 hover:underline"
            >
              {label}
            </Link>
          )
        },
      },
      {
        accessorKey: 'transaction_type',
        header: 'نوع المعاملة',
        cell: ({ row }) => {
          const cfg = TRANSACTION_TYPE_COLORS[row.original.transaction_type]
          if (!cfg) return '—'
          return <ColoredBadge {...cfg} />
        },
      },
      {
        id: 'arrival_port',
        header: 'ميناء الوصول',
        cell: ({ row }) =>
          row.original.port_of_entry?.name_ar ??
          row.original.port_of_discharge?.name_ar ??
          '—',
      },
      {
        accessorKey: 'client',
        header: 'العميل',
        cell: ({ row }) => row.original.client?.name_ar ?? '—',
      },
      {
        id: 'sub_client',
        header: 'العميل الفرعي',
        cell: ({ row }) => row.original.sub_client?.name_ar ?? '—',
      },
      {
        accessorKey: 'shipment_type',
        header: 'نوع الشحنة',
        cell: ({ row }) => {
          const type = row.original.shipment_type
          if (type == null) return <span className="text-xs text-slate-400">—</span>
          const cfg = SHIPMENT_TYPE_COLORS[type]
          if (!cfg) return '—'
          return <ColoredBadge {...cfg} />
        },
      },
      {
        accessorKey: 'bl_number',
        header: 'رقم البوليصة',
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">{row.original.bl_number ?? '—'}</span>
        ),
      },
      {
        accessorKey: 'bayan_number',
        header: 'رقم البيان',
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">{row.original.bayan_number ?? '—'}</span>
        ),
      },
      {
        accessorKey: 'containers_count',
        header: 'عدد الحاويات',
        cell: ({ row }) => (
          <span className="text-sm font-medium text-slate-700">
            {row.original.containers_count ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'gross_weight',
        header: 'الوزن الإجمالي',
        cell: ({ row }) =>
          row.original.gross_weight != null ? (
            <span className="text-sm text-slate-700">
              {row.original.gross_weight.toLocaleString('ar-SA')} كجم
            </span>
          ) : (
            '—'
          ),
      },
      {
        accessorKey: 'payment_responsibility',
        header: 'مسؤولية الدفع',
        cell: ({ row }) => {
          const value = row.original.payment_responsibility
          if (value == null) return '—'
          const cfg = PAYMENT_RESPONSIBILITY_COLORS[value]
          if (!cfg) return '—'
          return <ColoredBadge {...cfg} />
        },
      },
      {
        id: 'actions',
        header: 'الإجراءات',
        cell: ({ row }) => (
          <div className="flex items-center justify-start gap-0.5">
            {onView && (
              <button
                type="button"
                className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-700"
                onClick={() => onView(row.original.id)}
                title="عرض"
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                className="rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50"
                onClick={() => onEdit(row.original.id)}
                title="تعديل"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                onClick={() => onDelete(row.original.id)}
                title="حذف"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ),
      },
    ]

    return columns
  }, [page, pageSize, onView, onEdit, onDelete])
}
