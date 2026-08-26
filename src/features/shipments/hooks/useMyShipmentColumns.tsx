import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import type { Shipment, ShipmentStage } from '../types/shipment.type'
import { ColoredBadge } from '../components/ColoredBadge'
import { PaymentResponsibilityBadge } from '../components/shared/PaymentResponsibilityBadge'
import {
  SHIPMENT_MODE_COLORS,
  STAGE_COLORS,
  STAGE_LABELS,
  SHIPMENT_MODE_LABELS,
  OPERATION_TYPE_LABELS,
} from '../utils/shipmentLabels'
import { formatShipmentDateTime } from '../utils/shipmentTableConstants'
import {
  getMyShipmentOpenActionLabel,
  getMyShipmentOpenPath,
  type MyShipmentListTab,
} from '../utils/shipmentWorkflow'

function followUpEta(shipment: Shipment): string {
  return formatShipmentDateTime(
    shipment.latest_expected_arrival_at ?? null
  )
}

function readinessLabel(shipment: Shipment): string {
  const ready = shipment.transport_readiness?.ready ?? shipment.transport_readiness?.is_ready_for_transport
  if (ready == null) return '—'
  return ready ? 'جاهزة' : 'غير جاهزة'
}

export function useMyShipmentColumns(tab: MyShipmentListTab = 'active') {
  return useMemo<ColumnDef<Shipment>[]>(
    () => [
      {
        accessorKey: 'transaction_number',
        header: 'رقم المعاملة',
        cell: ({ row }) => (
          <Link
            to={getMyShipmentOpenPath(row.original, tab)}
            className="mono text-xs font-semibold text-navy-700 hover:text-navy-900 hover:underline"
          >
            {row.original.transaction_number ?? '—'}
          </Link>
        ),
      },
      {
        accessorKey: 'client',
        header: 'العميل',
        cell: ({ row }) =>
          row.original.client?.name_ar ?? row.original.client?.name_en ?? '—',
      },
      {
        accessorKey: 'bl_number',
        header: 'B/L أو AWB',
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">{row.original.bl_number ?? '—'}</span>
        ),
      },
      {
        id: 'mode_type',
        header: 'نوع/وسيلة الشحنة',
        cell: ({ row }) => {
          const mode = row.original.shipment_mode
          const typeLabel = OPERATION_TYPE_LABELS[row.original.operation_type]
          const modeCfg = SHIPMENT_MODE_COLORS[mode]
          return (
            <div className="flex flex-wrap items-center gap-1">
              {typeLabel ? (
                <span className="text-xs text-slate-600">{typeLabel}</span>
              ) : null}
              {modeCfg ? (
                <ColoredBadge {...modeCfg} />
              ) : (
                <span className="text-xs text-slate-500">
                  {SHIPMENT_MODE_LABELS[mode] ?? mode ?? '—'}
                </span>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: 'current_stage',
        header: 'المرحلة الحالية',
        cell: ({ row }) => {
          const stage = row.original.current_stage as ShipmentStage
          const colors = STAGE_COLORS[stage]
          return (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colors?.bg ?? 'bg-slate-100'} ${colors?.text ?? 'text-slate-700'}`}
            >
              {STAGE_LABELS[stage] ?? stage}
            </span>
          )
        },
      },
      {
        id: 'payment_responsibility',
        header: 'مسؤولية السداد',
        cell: ({ row }) => <PaymentResponsibilityBadge shipment={row.original} size="sm" />,
      },
      {
        id: 'expected_arrival',
        header: 'تاريخ الوصول المتوقع',
        cell: ({ row }) => (
          <span className="text-xs text-slate-600">{followUpEta(row.original)}</span>
        ),
      },
      {
        id: 'readiness',
        header: 'الجاهزية',
        cell: ({ row }) => (
          <span className="text-xs text-slate-600">{readinessLabel(row.original)}</span>
        ),
      },
      {
        accessorKey: 'updated_at',
        header: 'آخر تحديث',
        cell: ({ row }) => (
          <span className="text-xs text-slate-600">
            {formatShipmentDateTime(row.original.updated_at)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'الإجراء',
        cell: ({ row }) => (
          <Link
            to={getMyShipmentOpenPath(row.original, tab)}
            className="inline-flex items-center rounded-md bg-navy-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-navy-800"
          >
            {getMyShipmentOpenActionLabel(row.original)}
          </Link>
        ),
      },
    ],
    [tab]
  )
}
