import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import type { Shipment } from '../types/shipment.type'
import { ColoredBadge } from '../components/ColoredBadge'
import { DeliveryOrderInvoiceCell } from '../components/representative/DeliveryOrderInvoiceCell'
import { SHIPMENT_MODE_COLORS, SHIPMENT_MODE_LABELS, STAGE_COLORS, STAGE_LABELS } from '../utils/shipmentLabels'
import {
  hasContainerReturnEmail,
  representativeDoStatusLabel,
  representativeDoSummary,
  shipmentArrivalPortName,
  shipmentClientName,
} from '../utils/representativeQueue'

export function useRepresentativeQueueColumns(canAttachInvoice: boolean) {
  return useMemo<ColumnDef<Shipment>[]>(
    () => [
      {
        accessorKey: 'bl_number',
        header: 'رقم البوليصة',
        cell: ({ row }) => (
          <Link
            to={`/shipments/representative/${row.original.id}`}
            className="mono text-sm font-semibold text-navy-700 hover:text-navy-900 hover:underline"
          >
            {row.original.bl_number?.trim() || '—'}
          </Link>
        ),
      },
      {
        accessorKey: 'transaction_number',
        header: 'رقم المعاملة',
        cell: ({ row }) => (
          <Link
            to={`/shipments/representative/${row.original.id}`}
            className="mono text-xs font-semibold text-navy-700 hover:text-navy-900 hover:underline"
          >
            {row.original.transaction_number ?? '—'}
          </Link>
        ),
      },
      {
        accessorKey: 'bayan_number',
        header: 'رقم البيان',
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">{row.original.bayan_number?.trim() || '—'}</span>
        ),
      },
      {
        accessorKey: 'client',
        header: 'العميل',
        cell: ({ row }) => shipmentClientName(row.original) || '—',
      },
      {
        id: 'arrival_port',
        header: 'ميناء الوصول',
        cell: ({ row }) => shipmentArrivalPortName(row.original) || '—',
      },
      {
        accessorKey: 'shipment_mode',
        header: 'وسيلة الشحن',
        cell: ({ row }) => {
          const cfg = SHIPMENT_MODE_COLORS[row.original.shipment_mode]
          if (!cfg) {
            return SHIPMENT_MODE_LABELS[row.original.shipment_mode] ?? row.original.shipment_mode ?? '—'
          }
          return <ColoredBadge {...cfg} />
        },
      },
      {
        accessorKey: 'current_stage',
        header: 'المرحلة',
        cell: ({ row }) => {
          const stage = row.original.current_stage
          const label = STAGE_LABELS[stage] ?? stage ?? '—'
          const cfg = STAGE_COLORS[stage]
          return (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                cfg ? `${cfg.bg} ${cfg.text}` : 'bg-slate-100 text-slate-700'
              }`}
            >
              {label}
            </span>
          )
        },
      },
      {
        accessorKey: 'delivery_order_number',
        header: 'رقم الإذن',
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">
            {row.original.delivery_order_number?.trim() || '—'}
          </span>
        ),
      },
      {
        id: 'do_status',
        header: 'حالة الإذن',
        cell: ({ row }) => {
          const linked = representativeDoStatusLabel(representativeDoSummary(row.original).status) === 'مربوط'
          return (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                linked ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
              }`}
            >
              {linked ? 'مربوط' : 'غير مربوط'}
            </span>
          )
        },
      },
      {
        id: 'container_return_email',
        header: 'إيميل رجوع الحاويات',
        cell: ({ row }) => {
          const present = hasContainerReturnEmail(representativeDoSummary(row.original).email)
          return (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                present ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
              }`}
            >
              {present ? 'موجود' : 'غير موجود'}
            </span>
          )
        },
      },
      {
        id: 'do_invoice',
        header: 'فاتورة الإذن',
        cell: ({ row }) => (
          <DeliveryOrderInvoiceCell shipment={row.original} canAttach={canAttachInvoice} />
        ),
      },
      {
        id: 'actions',
        header: 'الإجراء',
        cell: ({ row }) => (
          <Link
            to={`/shipments/representative/${row.original.id}`}
            className="inline-flex items-center rounded-md bg-navy-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-navy-800"
          >
            فتح
          </Link>
        ),
      },
    ],
    [canAttachInvoice]
  )
}
