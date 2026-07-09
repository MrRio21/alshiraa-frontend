import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Shipment } from '../types/shipment.type'
import { ColoredBadge } from '../components/ColoredBadge'
import { ShipmentStatusBadge } from '../components/ShipmentStatusBadge'
import {
  TRANSACTION_TYPE_COLORS,
  CARGO_TYPE_COLORS,
  PAYMENT_STATUS_COLORS,
  SHIPMENT_TYPE_COLORS,
  SHIPMENT_WORKFLOW_STATUS_COLORS,
  formatShipmentDate,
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
          <span className="text-slate-400 text-xs">
            {(page - 1) * pageSize + row.index + 1}
          </span>
        ),
      },
      {
        accessorKey: 'transaction_number',
        header: 'رقم الشحنة',
        cell: ({ row }) => {
          const label =
            row.original.transaction_number ?? row.original.shipment_number ?? '—'
          return (
            <Link
              to={`/shipments/${row.original.id}`}
              className="mono text-xs font-medium text-navy-700 hover:underline"
            >
              {label}
            </Link>
          )
        },
      },
      {
        accessorKey: 'client',
        header: 'العميل',
        cell: ({ row }) => row.original.client?.name_ar ?? row.original.client_id,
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
        accessorKey: 'cargo_type',
        header: 'نوع البضاعة',
        cell: ({ row }) => {
          const cfg = CARGO_TYPE_COLORS[row.original.cargo_type]
          if (!cfg) return '—'
          return <ColoredBadge {...cfg} />
        },
      },
      {
        id: 'agent',
        header: 'الوكيل',
        cell: ({ row }) => row.original.agent?.name_ar ?? '—',
      },
      {
        id: 'shipping_line',
        header: 'خط الملاحة',
        cell: ({ row }) => row.original.shipping_line?.name_ar ?? '—',
      },
      {
        id: 'port_of_loading',
        header: 'ميناء التحميل',
        cell: ({ row }) => row.original.port_of_loading?.name_ar ?? '—',
      },
      {
        id: 'port_of_discharge',
        header: 'ميناء التفريغ',
        cell: ({ row }) =>
          row.original.port_of_discharge?.name_ar ??
          row.original.port_of_entry?.name_ar ??
          '—',
      },
      {
        accessorKey: 'containers_count',
        header: 'عدد الحاويات',
        cell: ({ row }) => row.original.containers_count ?? '—',
      },
      {
        accessorKey: 'volume_cbm',
        header: 'الحجم (CBM)',
        cell: ({ row }) => row.original.volume_cbm ?? '—',
      },
      {
        accessorKey: 'gross_weight',
        header: 'الوزن الإجمالي',
        cell: ({ row }) =>
          row.original.gross_weight != null ? `${row.original.gross_weight} kg` : '—',
      },
      {
        accessorKey: 'shipping_date',
        header: 'تاريخ الشحن',
        cell: ({ row }) => formatShipmentDate(row.original.shipping_date),
      },
      {
        id: 'expected_arrival',
        header: 'تاريخ الوصول المتوقع',
        cell: ({ row }) =>
          formatShipmentDate(
            row.original.expected_arrival_date ?? row.original.estimated_arrival
          ),
      },
      {
        accessorKey: 'customs_payment_status',
        header: 'حالة الدفع',
        cell: ({ row }) => {
          const cfg = PAYMENT_STATUS_COLORS[row.original.customs_payment_status]
          if (!cfg) return '—'
          return <ColoredBadge {...cfg} />
        },
      },
      {
        accessorKey: 'current_status',
        header: 'حالة التخليص',
        cell: ({ row }) => {
          const status = row.original.current_status
          if (!status) return <span className="text-slate-400 text-xs">—</span>
          return <ShipmentStatusBadge label={status.name_ar} color={status.color} />
        },
      },
      {
        accessorKey: 'shipment_type',
        header: 'نوع الشحنة',
        cell: ({ row }) => {
          const type = row.original.shipment_type
          if (type == null) return <span className="text-slate-400 text-xs">—</span>
          const cfg = SHIPMENT_TYPE_COLORS[type]
          if (!cfg) return '—'
          return <ColoredBadge {...cfg} />
        },
      },
      {
        accessorKey: 'shipment_status',
        header: 'حالة سير العمل',
        cell: ({ row }) => {
          const status = row.original.shipment_status
          if (status == null) return <span className="text-slate-400 text-xs">—</span>
          const cfg = SHIPMENT_WORKFLOW_STATUS_COLORS[status]
          if (!cfg) return '—'
          return <ColoredBadge {...cfg} />
        },
      },
      {
        id: 'actions',
        header: 'إجراءات',
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            {onView && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-slate-500 hover:text-navy-700"
                onClick={() => onView(row.original.id)}
                title="عرض"
              >
                <Eye className="h-4 w-4" />
              </Button>
            )}
            {onEdit && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-slate-500 hover:text-navy-700"
                onClick={() => onEdit(row.original.id)}
                title="تعديل"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            )}
            {onDelete && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-slate-500 hover:text-red-600"
                onClick={() => onDelete(row.original.id)}
                title="حذف"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        ),
      },
    ]

    return columns
  }, [page, pageSize, onView, onEdit, onDelete])
}
