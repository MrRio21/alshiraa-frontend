import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { Shipment, ShipmentStage } from '../types/shipment.type'
import { ColoredBadge } from '../components/ColoredBadge'
import {
  OPERATION_TYPE_COLORS,
  SHIPMENT_MODE_COLORS,
  STAGE_COLORS,
  STAGE_LABELS,
  formatQty,
} from '../utils/shipmentLabels'
import { Can } from '@/components/shared/Can'
import { canCorrectReception, canEditOperationShipment } from '../utils/shipmentWorkflow'
import { useAuthStore } from '@/store/authStore'
import { t, useI18nLanguage } from '@/i18n/t'

interface UseShipmentColumnsOptions {
  page: number
  pageSize?: number
  onView?: (id: number) => void
  onEdit?: (id: number) => void
  onDelete?: (id: number) => void
}

export function useShipmentColumns(options: UseShipmentColumnsOptions) {
  const language = useI18nLanguage()
  const { page, pageSize = 10, onView, onEdit, onDelete } = options
  const user = useAuthStore((state) => state.user)
  const hasUpdate = useAuthStore((state) => state.hasPermission('shipments.update'))
  const hasOverride = useAuthStore((state) =>
    state.hasPermission('shipments.override-operation-lock')
  )

  return useMemo<ColumnDef<Shipment>[]>(() => {
    const columns: ColumnDef<Shipment>[] = [
      {
        id: 'row_number',
        header: '#',
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => (
          <span className="text-xs text-slate-400">
            {(page - 1) * pageSize + row.index + 1}
          </span>
        ),
      },
      {
        accessorKey: 'transaction_number',
        header: t('رقم المعاملة'),
        cell: ({ row }) => (
          <Link
            to={`/shipments/${row.original.id}`}
            className="mono text-xs font-semibold text-navy-700 hover:text-navy-900 hover:underline"
          >
            {row.original.transaction_number ?? '—'}
          </Link>
        ),
      },
      {
        accessorKey: 'operation_type',
        header: t('نوع المعاملة'),
        meta: { className: 'hidden xl:table-cell' },
        cell: ({ row }) => {
          const cfg = OPERATION_TYPE_COLORS[row.original.operation_type]
          if (!cfg) return row.original.operation_type ?? '—'
          return <ColoredBadge {...cfg} />
        },
      },
      {
        id: 'arrival_port',
        header: t('ميناء الوصول'),
        meta: { className: 'hidden xl:table-cell' },
        cell: ({ row }) => row.original.port_of_entry?.name_ar ?? '—',
      },
      {
        accessorKey: 'client',
        header: t('العميل'),
        cell: ({ row }) => row.original.client?.name_ar ?? '—',
      },
      {
        id: 'sub_client',
        header: t('العميل الفرعي'),
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => row.original.sub_client?.name_ar ?? '—',
      },
      {
        accessorKey: 'shipment_mode',
        header: t('وسيلة الشحن'),
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => {
          const cfg = SHIPMENT_MODE_COLORS[row.original.shipment_mode]
          if (!cfg) return row.original.shipment_mode ?? '—'
          return <ColoredBadge {...cfg} />
        },
      },
      {
        accessorKey: 'bl_number',
        header: t('رقم البوليصة'),
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">{row.original.bl_number ?? '—'}</span>
        ),
      },
      {
        accessorKey: 'bayan_number',
        header: t('رقم البيان'),
        meta: { className: 'hidden xl:table-cell' },
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">{row.original.bayan_number ?? '—'}</span>
        ),
      },
      {
        accessorKey: 'containers_count',
        header: t('عدد الحاويات'),
        meta: { className: 'hidden lg:table-cell' },
        cell: ({ row }) => (
          <span className="text-sm font-medium text-slate-700">
            {row.original.containers_count ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'gross_weight',
        header: t('الوزن الإجمالي'),
        meta: { className: 'hidden xl:table-cell' },
        cell: ({ row }) =>
          row.original.gross_weight != null ? (
            <span className="text-sm text-slate-700">
              {formatQty(row.original.gross_weight)}  {t('كجم')}
            </span>
          ) : (
            '—'
          ),
      },
      {
        accessorKey: 'current_stage',
        header: t('المرحلة'),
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
        id: 'actions',
        header: t('الإجراءات'),
        cell: ({ row }) => (
          <div className="flex items-center justify-start gap-0.5">
            {onView && (
              <button
                type="button"
                className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-700"
                onClick={() => onView(row.original.id)}
                title={t('عرض')}
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
            )}
            {onEdit && canEditOperationShipment(row.original, hasUpdate, user) && (
              <Can permission="shipments.update">
                <button
                  type="button"
                  className="rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50"
                  onClick={() => onEdit(row.original.id)}
                  title={t('تعديل')}
                  aria-label={t('تعديل')}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </Can>
            )}
            {onEdit && canCorrectReception(row.original, hasUpdate, hasOverride) && (
              <Can allOf={['shipments.update', 'shipments.override-operation-lock']}>
                <button
                  type="button"
                  className="rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50"
                  onClick={() => onEdit(row.original.id)}
                  title={t('تصحيح بيانات الاستقبال')}
                  aria-label={t('تصحيح بيانات الاستقبال')}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </Can>
            )}
            {onDelete && (
              <Can permission="shipments.destroy">
                <button
                  type="button"
                  className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                  onClick={() => onDelete(row.original.id)}
                  title={t('حذف')}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </Can>
            )}
          </div>
        ),
      },
    ]

    return columns
  }, [language, page, pageSize, onView, onEdit, onDelete, user, hasUpdate, hasOverride])
}
