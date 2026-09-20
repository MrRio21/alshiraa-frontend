import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { StatusBadge } from '@/components/shared/StatusBadge'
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
import { shipmentArrivalPortName } from '../utils/representativeQueue'
import { canViewTransportReadiness } from '../utils/shipmentDepartmentSession'
import { useAuthStore } from '@/store/authStore'
import { t, useI18nLanguage } from '@/i18n/t'

const TRANSFERRED_STAGES: ShipmentStage[] = ['transport', 'yard', 'closure', 'closed', 'settled']

function followUpEta(shipment: Shipment): string {
  return formatShipmentDateTime(
    shipment.follow_up_expected_arrival_at ?? shipment.latest_expected_arrival_at ?? null
  )
}

function isTransportReady(shipment: Shipment): boolean | null {
  const ready = shipment.transport_readiness?.ready ?? shipment.transport_readiness?.is_ready_for_transport
  if (typeof ready === 'boolean') return ready
  return null
}

function ReadinessCell({ shipment }: { shipment: Shipment }) {
  if (TRANSFERRED_STAGES.includes(shipment.current_stage)) {
    return <StatusBadge variant="info" label={t('تم التحويل للنقل')} />
  }

  const ready = isTransportReady(shipment)
  if (ready == null) {
    return <span className="text-xs text-slate-400">—</span>
  }

  return (
    <StatusBadge
      variant={ready ? 'success' : 'warning'}
      label={ready ? t('جاهزة للنقل') : t('غير جاهزة للنقل')}
    />
  )
}

export function useMyShipmentColumns(tab: MyShipmentListTab = 'active') {
  const language = useI18nLanguage()
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const showReadiness = canViewTransportReadiness(user, hasPermission)

  return useMemo<ColumnDef<Shipment>[]>(() => {
    const columns: ColumnDef<Shipment>[] = [
      {
        accessorKey: 'transaction_number',
        header: t('رقم المعاملة'),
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
        header: t('العميل'),
        cell: ({ row }) =>
          row.original.client?.name_ar ?? row.original.client?.name_en ?? '—',
      },
      {
        id: 'arrival_port',
        header: t('ميناء الوصول'),
        meta: { className: 'hidden xl:table-cell' },
        cell: ({ row }) => shipmentArrivalPortName(row.original) || '—',
      },
      {
        accessorKey: 'bl_number',
        header: t('B/L أو AWB'),
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">{row.original.bl_number ?? '—'}</span>
        ),
      },
      {
        id: 'mode_type',
        header: t('نوع/وسيلة الشحنة'),
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => {
          const mode = row.original.shipment_mode
          const typeLabel = t(OPERATION_TYPE_LABELS[row.original.operation_type])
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
                  {t(SHIPMENT_MODE_LABELS[mode]) ?? mode ?? '—'}
                </span>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: 'current_stage',
        header: t('المرحلة الحالية'),
        cell: ({ row }) => {
          const stage = row.original.current_stage as ShipmentStage
          const colors = STAGE_COLORS[stage]
          return (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colors?.bg ?? 'bg-slate-100'} ${colors?.text ?? 'text-slate-700'}`}
            >
              {t(STAGE_LABELS[stage]) ?? stage}
            </span>
          )
        },
      },
      {
        id: 'payment_responsibility',
        header: t('مسؤولية السداد'),
        meta: { className: 'hidden xl:table-cell' },
        cell: ({ row }) => <PaymentResponsibilityBadge shipment={row.original} size="sm" />,
      },
      {
        id: 'expected_arrival',
        header: t('تاريخ الوصول المتوقع'),
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => (
          <span className="text-xs text-slate-600">{followUpEta(row.original)}</span>
        ),
      },
      ...(showReadiness
        ? [
            {
              id: 'readiness',
              header: t('جاهزية النقل'),
              meta: { className: 'hidden lg:table-cell' },
              cell: ({ row }) => <ReadinessCell shipment={row.original} />,
            } as ColumnDef<Shipment>,
          ]
        : []),
      {
        accessorKey: 'updated_at',
        header: t('آخر تحديث'),
        meta: { className: 'hidden xl:table-cell' },
        cell: ({ row }) => (
          <span className="text-xs text-slate-600">
            {formatShipmentDateTime(row.original.updated_at)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: t('الإجراء'),
        cell: ({ row }) => (
          <Link
            to={getMyShipmentOpenPath(row.original, tab)}
            className="inline-flex items-center rounded-md bg-navy-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-navy-800"
          >
            {getMyShipmentOpenActionLabel(row.original)}
          </Link>
        ),
      },
    ]

    return columns
  }, [language, showReadiness, tab])
}
