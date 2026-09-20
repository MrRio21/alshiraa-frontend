import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import type { Shipment } from '../types/shipment.type'
import { ColoredBadge } from '../components/ColoredBadge'
import { ContainerReturnEirField } from '../components/representative/ContainerReturnEirField'
import { SHIPMENT_MODE_COLORS, SHIPMENT_MODE_LABELS, STAGE_COLORS, STAGE_LABELS } from '../utils/shipmentLabels'
import {
  representativeDoSummary,
  shipmentArrivalPortName,
  shipmentClientName,
} from '../utils/representativeQueue'
import { isFollowUpDoLinked } from '../utils/followUpWorkspace'
import {
  getAssignedRepresentativeDisplay,
  isRepresentativeCoverageMismatchState,
  resolveRepresentativeAssignmentState,
} from '../utils/representativeAssignment'
import { t, useI18nLanguage } from '@/i18n/t'


export function useRepresentativeQueueColumns(canAttachInvoice: boolean) {
  const language = useI18nLanguage()
  return useMemo<ColumnDef<Shipment>[]>(
    () => [
      {
        accessorKey: 'bl_number',
        header: t('رقم البوليصة'),
        cell: ({ row }) => (
          <Link
            to={`/shipments/representative/${row.original.id}`}
            className="mono break-all text-[12px] font-semibold text-navy-700 hover:text-navy-900 hover:underline"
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
            className="mono break-all text-[11px] font-semibold text-navy-700 hover:text-navy-900 hover:underline"
          >
            {row.original.transaction_number ?? '—'}
          </Link>
        ),
      },
      {
        accessorKey: 'bayan_number',
        header: t('رقم البيان'),
        meta: { className: 'hidden xl:table-cell' },
        cell: ({ row }) => (
          <span className="mono text-[11px] text-slate-700">{row.original.bayan_number?.trim() || '—'}</span>
        ),
      },
      {
        accessorKey: 'client',
        header: t('العميل'),
        meta: { className: 'max-w-[7rem] whitespace-normal' },
        cell: ({ row }) => (
          <span className="line-clamp-2 whitespace-normal break-words text-[12px]">
            {shipmentClientName(row.original) || '—'}
          </span>
        ),
      },
      {
        id: 'arrival_port',
        header: t('ميناء الدخول'),
        meta: { className: 'max-w-[7.5rem] whitespace-normal' },
        cell: ({ row }) => (
          <span className="line-clamp-2 whitespace-normal break-words text-[12px]">
            {shipmentArrivalPortName(row.original) || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'shipment_mode',
        header: t('وسيلة الشحن'),
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => {
          const cfg = SHIPMENT_MODE_COLORS[row.original.shipment_mode]
          if (!cfg) {
            const fallback = SHIPMENT_MODE_LABELS[row.original.shipment_mode]
            return fallback ? t(fallback) : (row.original.shipment_mode ?? '—')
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
          const label = STAGE_LABELS[stage] ? t(STAGE_LABELS[stage]) : (stage ?? '—')
          const cfg = STAGE_COLORS[stage]
          return (
            <span
              className={`inline-flex items-center rounded-full px-2 py-0 text-[11px] font-medium ${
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
          <span className="mono text-[11px] text-slate-700">
            {row.original.delivery_order_number?.trim() || '—'}
          </span>
        ),
      },
      {
        id: 'assigned_representative',
        header: t('المندوب المسؤول'),
        meta: { className: 'max-w-[8rem] whitespace-normal' },
        cell: ({ row }) => {
          const name = getAssignedRepresentativeDisplay(row.original)
          const mismatch = isRepresentativeCoverageMismatchState(
            resolveRepresentativeAssignmentState(row.original)
          )
          return (
            <div className="whitespace-normal">
              <span className={`line-clamp-2 break-words text-[12px] ${mismatch ? 'text-amber-800' : ''}`}>
                {name}
              </span>
              {mismatch ? <p className="mt-0.5 text-[10px] text-amber-700">{t('خارج نطاق التغطية')}</p> : null}
            </div>
          )
        },
      },
      {
        id: 'do_status',
        header: t('حالة الإذن'),
        cell: ({ row }) => {
          const linked = isFollowUpDoLinked(representativeDoSummary(row.original).status)
          return (
            <span
              className={`inline-flex items-center rounded-full px-2 py-0 text-[11px] font-medium ${
                linked ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
              }`}
            >
              {linked ? t('مربوط') : t('غير مربوط')}
            </span>
          )
        },
      },
      {
        id: 'container_return_eir',
        header: t('رجوع الحاوية'),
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
            className="inline-flex items-center rounded-md bg-navy-700 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-navy-800"
            title={t('فتح الشحنة')}
          >
            
            {t('فتح')}
          </Link>
        ),
      },
    ],
    [canAttachInvoice, language]
  )
}
