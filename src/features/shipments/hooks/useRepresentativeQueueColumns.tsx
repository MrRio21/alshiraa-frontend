import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import type { Shipment } from '../types/shipment.type'
import { ColoredBadge } from '../components/ColoredBadge'
import { ContainerReturnEirField } from '../components/representative/ContainerReturnEirField'
import { SHIPMENT_MODE_COLORS, SHIPMENT_MODE_LABELS, STAGE_COLORS, STAGE_LABELS } from '../utils/shipmentLabels'
import {
  representativeDoStatusLabel,
  representativeDoSummary,
  shipmentArrivalPortName,
  shipmentClientName,
} from '../utils/representativeQueue'
import {
  getRepresentativeAssignmentStateLabel,
  resolveRepresentativeAssignmentState,
} from '../utils/representativeAssignment'
import { t } from '@/i18n/t'

export function useRepresentativeQueueColumns(canAttachInvoice: boolean) {
  return useMemo<ColumnDef<Shipment>[]>(
    () => [
      {
        accessorKey: 'bl_number',
        header: t('رقم البوليصة'),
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
        header: t('رقم المعاملة'),
        meta: { className: 'hidden lg:table-cell' },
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
        header: t('رقم البيان'),
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">{row.original.bayan_number?.trim() || '—'}</span>
        ),
      },
      {
        accessorKey: 'client',
        header: t('العميل'),
        cell: ({ row }) => shipmentClientName(row.original) || '—',
      },
      {
        id: 'arrival_port',
        header: 'ميناء الدخول',
        cell: ({ row }) => shipmentArrivalPortName(row.original) || '—',
      },
      {
        accessorKey: 'shipment_mode',
        header: t('وسيلة الشحن'),
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => {
          const cfg = SHIPMENT_MODE_COLORS[row.original.shipment_mode]
          if (!cfg) {
            return t(SHIPMENT_MODE_LABELS[row.original.shipment_mode]) ?? row.original.shipment_mode ?? '—'
          }
          return <ColoredBadge {...cfg} />
        },
      },
      {
        accessorKey: 'current_stage',
        header: t('المرحلة'),
        meta: { className: 'hidden xl:table-cell' },
        cell: ({ row }) => {
          const stage = row.original.current_stage
          const label = t(STAGE_LABELS[stage]) ?? stage ?? '—'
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
        header: t('رقم الإذن'),
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">
            {row.original.delivery_order_number?.trim() || '—'}
          </span>
        ),
      },
      {
        id: 'invoices',
        header: t('الفواتير'),
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => (
          <Link
            to={`/shipments/representative/${row.original.id}`}
            className="text-xs font-medium text-navy-700 hover:underline"
          >
            
            {t('فتح الفواتير')}
          </Link>
        ),
      },
      {
        id: 'do_status',
        header: t('حالة الإذن'),
        cell: ({ row }) => {
          const linked = representativeDoStatusLabel(representativeDoSummary(row.original).status) === 'مربوط'
          const assignmentState = resolveRepresentativeAssignmentState(row.original)
          const assignmentLabel = getRepresentativeAssignmentStateLabel(assignmentState)
          return (
            <div className="space-y-1">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  linked ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                }`}
              >
                {linked ? 'مربوط' : 'غير مربوط'}
              </span>
              {assignmentLabel ? (
                <p className="text-[11px] text-slate-500">{assignmentLabel}</p>
              ) : null}
            </div>
          )
        },
      },
      {
        id: 'container_return_eir',
        header: t('صورة رجوع الحاويات'),
        cell: ({ row }) => (
          <ContainerReturnEirField
            shipmentId={row.original.id}
            canAttach={canAttachInvoice}
            compact
          />
        ),
      },
      {
        id: 'actions',
        header: t('الإجراء'),
        cell: ({ row }) => (
          <Link
            to={`/shipments/representative/${row.original.id}`}
            className="inline-flex items-center rounded-md bg-navy-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-navy-800"
            title={t('فتح الشحنة والفواتير')}
          >
            
            {t('فتح')}
          </Link>
        ),
      },
    ],
    [canAttachInvoice]
  )
}
