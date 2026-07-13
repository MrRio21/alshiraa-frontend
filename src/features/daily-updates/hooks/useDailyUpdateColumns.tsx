import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import {
  Pencil,
  History,
  MessageCircle,
  Mail,
  MoreHorizontal,
  ArrowUpDown,
} from 'lucide-react'
import type { DailyUpdateDashboardItem } from '../types/dailyUpdate.type'
import { ColoredBadge } from '@/features/shipments/components/ColoredBadge'
import {
  CUSTOMS_PAYMENT_STATUS_BADGES,
  DELIVERY_ORDER_STATUS_BADGES,
  formatDailyUpdateDate,
  resolveClientName,
  resolveIntermediaryName,
  resolveLookupName,
} from '../utils/dailyUpdateConstants'
import { cn } from '@/lib/utils'

interface UseDailyUpdateColumnsOptions {
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  onSortChange?: (sortBy: string, sortDir: 'asc' | 'desc') => void
  onEdit?: (row: DailyUpdateDashboardItem) => void
  onHistory?: (row: DailyUpdateDashboardItem) => void
  onShareWhatsApp?: (row: DailyUpdateDashboardItem) => void
  onShareEmail?: (row: DailyUpdateDashboardItem) => void
}

function renderStatusName(name: string) {
  if (name === '—') return <span className="text-slate-400">—</span>
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
      {name}
    </span>
  )
}

export function useDailyUpdateColumns(options: UseDailyUpdateColumnsOptions) {
  const {
    sortBy,
    sortDir,
    onSortChange,
    onEdit,
    onHistory,
    onShareWhatsApp,
    onShareEmail,
  } = options

  return useMemo<ColumnDef<DailyUpdateDashboardItem>[]>(() => {
    const sortableHeader = (label: string, column: string) => (
      <button
        type="button"
        className="inline-flex items-center gap-1 hover:text-[#1B4F9C]"
        onClick={() => {
          if (!onSortChange) return
          const nextDir =
            sortBy === column && sortDir === 'desc' ? 'asc' : 'desc'
          onSortChange(column, nextDir)
        }}
      >
        {label}
        {onSortChange && <ArrowUpDown className="h-3 w-3 opacity-60" />}
      </button>
    )

    return [
      {
        accessorKey: 'bayan_number',
        header: () => sortableHeader('رقم البيان', 'bayan_number'),
        cell: ({ row }) => (
          <span className="mono text-xs font-medium text-slate-800">
            {row.original.bayan_number ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'transaction_number',
        header: () => sortableHeader('رقم المعاملة', 'transaction_number'),
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">
            {row.original.transaction_number ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'bl_number',
        header: () => sortableHeader('رقم بوليصة الشحن', 'bl_number'),
        cell: ({ row }) => (
          <span className="mono text-xs text-slate-700">{row.original.bl_number ?? '—'}</span>
        ),
      },
      {
        id: 'client',
        header: 'اسم العميل',
        cell: ({ row }) => (
          <span className="text-sm font-medium text-slate-800">
            {resolveClientName(row.original.client)}
          </span>
        ),
      },
      {
        id: 'intermediary',
        header: 'الوسيط',
        cell: ({ row }) => (
          <span className="text-sm text-slate-700">
            {resolveIntermediaryName(row.original.agent, row.original.freight_forwarder)}
          </span>
        ),
      },
      {
        accessorKey: 'transaction_date_hijri',
        header: 'التاريخ الهجري',
        cell: ({ row }) => (
          <span className="text-sm text-slate-700">
            {row.original.transaction_date_hijri ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'latest_update_date',
        header: () => sortableHeader('تاريخ التحديث', 'update_date'),
        cell: ({ row }) => (
          <span className="text-sm text-slate-700">
            {formatDailyUpdateDate(row.original.latest_update_date)}
          </span>
        ),
      },
      {
        id: 'vessel_status',
        header: 'حالة الباخرة',
        cell: ({ row }) => renderStatusName(resolveLookupName(row.original.vessel_status)),
      },
      {
        id: 'port',
        header: 'الميناء',
        cell: ({ row }) => (
          <span className="text-sm text-slate-700">
            {row.original.port?.name_ar ?? row.original.port?.name ?? '—'}
          </span>
        ),
      },
      {
        id: 'customs_payment_status',
        header: 'الرسوم الجمركية',
        cell: ({ row }) => {
          const status = row.original.customs_payment_status
          if (status == null) return '—'
          const cfg = CUSTOMS_PAYMENT_STATUS_BADGES[status]
          if (!cfg) {
            return (
              <span className="text-sm">
                {row.original.customs_payment_status_label ?? '—'}
              </span>
            )
          }
          return <ColoredBadge {...cfg} />
        },
      },
      {
        id: 'clearance_status',
        header: 'حالة المعاملة',
        cell: ({ row }) => renderStatusName(resolveLookupName(row.original.clearance_status)),
      },
      {
        id: 'delivery_order_status',
        header: 'إذن التسليم',
        cell: ({ row }) => {
          const cfg = DELIVERY_ORDER_STATUS_BADGES[row.original.delivery_order_status]
          if (!cfg) {
            return (
              <span className="text-sm">
                {row.original.delivery_order_status_label ?? '—'}
              </span>
            )
          }
          return <ColoredBadge {...cfg} />
        },
      },
      {
        id: 'has_ground_rent',
        header: 'رسوم أرضيات',
        cell: ({ row }) =>
          row.original.has_ground_rent ? (
            <span className="text-sm font-medium text-slate-700">يوجد</span>
          ) : (
            <span className="text-slate-400">—</span>
          ),
      },
      {
        accessorKey: 'ground_rent_amount',
        header: 'قيمة الأرضيات',
        cell: ({ row }) =>
          row.original.ground_rent_amount != null ? (
            <span className="text-sm text-slate-700">
              {row.original.ground_rent_amount.toLocaleString('ar-SA')}
            </span>
          ) : (
            '—'
          ),
      },
      {
        accessorKey: 'notes',
        header: 'ملاحظات',
        cell: ({ row }) => (
          <span
            className="block max-w-[180px] truncate text-sm text-slate-600"
            title={row.original.notes ?? undefined}
          >
            {row.original.notes ?? '—'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'إجراءات',
        cell: ({ row }) => {
          const hasUpdate = row.original.latest_update_id != null
          return (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                disabled={!hasUpdate}
                onClick={() => onEdit?.(row.original)}
                className={cn(
                  'rounded-md p-1.5 transition-colors',
                  hasUpdate
                    ? 'text-[#1B4F9C] hover:bg-blue-50'
                    : 'cursor-not-allowed text-slate-300'
                )}
                title="تعديل"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onHistory?.(row.original)}
                className="rounded-md p-1.5 text-slate-600 transition-colors hover:bg-slate-100"
                title="السجل"
              >
                <History className="h-4 w-4" />
              </button>
              <div className="group relative">
                <button
                  type="button"
                  disabled={!hasUpdate}
                  className={cn(
                    'rounded-md p-1.5 transition-colors',
                    hasUpdate
                      ? 'text-slate-600 hover:bg-slate-100'
                      : 'cursor-not-allowed text-slate-300'
                  )}
                  title="مشاركة"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
                {hasUpdate && (
                  <div className="invisible absolute left-0 top-full z-30 mt-1 min-w-[160px] rounded-lg border border-slate-200 bg-white py-1 shadow-lg group-hover:visible group-focus-within:visible">
                    <button
                      type="button"
                      onClick={() => onShareWhatsApp?.(row.original)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <MessageCircle className="h-4 w-4 text-green-600" />
                      مشاركة عبر واتساب
                    </button>
                    <button
                      type="button"
                      onClick={() => onShareEmail?.(row.original)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Mail className="h-4 w-4 text-[#1B4F9C]" />
                      مشاركة عبر البريد
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        },
      },
    ]
  }, [
    sortBy,
    sortDir,
    onSortChange,
    onEdit,
    onHistory,
    onShareWhatsApp,
    onShareEmail,
  ])
}
