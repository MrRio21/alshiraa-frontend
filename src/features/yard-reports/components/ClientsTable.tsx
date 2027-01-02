import { Fragment, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { REPORT_EMPTY_CELL, REPORT_HEAD, REPORT_ROW, REPORT_TABLE, REPORT_TOTAL_ROW, REPORT_WRAP } from '@/features/accounting/components/shared/reportStyles'
import { formatAmount } from '@/features/accounting/components/shared/formatAmount'
import { t } from '@/i18n/t'
import { formatDate } from '@/lib/formatDate'
import { cn } from '@/lib/utils'
import type { ClientContainersRow, ContainerCounts, UnbilledRow, UnbilledTotals } from '../types/yardReport.type'
import { clientLabel } from '../utils/clientLabel'
import { ContainersTable } from './ContainersTable'

type Column<Row, Totals> = { label: string; cell: (row: Row) => ReactNode; total?: (totals: Totals) => ReactNode }

/** How many containers each client has inside; a client opens on them. */
export function ClientContainersTable({ rows, totals, showYard }: { rows: ClientContainersRow[]; totals: ContainerCounts; showYard: boolean }) {
  const columns: Column<ClientContainersRow, ContainerCounts>[] = [
    { label: t('إجمالي الحاويات'), cell: (row) => <b>{row.total}</b>, total: (sum) => sum.total },
    { label: t('ممتلئة'), cell: (row) => row.full, total: (sum) => sum.full },
    { label: t('فارغة'), cell: (row) => row.empty, total: (sum) => sum.empty },
    ...(totals.other > 0 ? [{ label: t('غير محدد'), cell: (row: ClientContainersRow) => row.other, total: (sum: ContainerCounts) => sum.other }] : []),
    { label: t('متأخرة'), cell: (row) => <span className={cn(row.overdue > 0 && 'font-semibold text-red-600')}>{row.overdue}</span>, total: (sum) => sum.overdue },
    { label: t('أقدم دخول'), cell: (row) => <bdi dir="ltr">{formatDate(row.oldest_entered_at)}</bdi> },
    { label: t('أطول مدة'), cell: (row) => t('{{days}} يوم', { days: row.max_days }) },
  ]
  return <ClientsTable rows={rows} totals={totals} columns={columns} details={(row) => <ContainersTable rows={row.containers} showYard={showYard} showClient={false} />} />
}

/** What each client owes on containers still inside, that no invoice charges yet. */
export function UnbilledTable({ rows, totals, showYard }: { rows: UnbilledRow[]; totals: UnbilledTotals; showYard: boolean }) {
  const columns: Column<UnbilledRow, UnbilledTotals>[] = [
    { label: t('إجمالي الحاويات'), cell: (row) => row.total, total: (sum) => sum.total },
    {
      label: t('التخزين'),
      cell: (row) => <>{formatAmount(row.storage)}{row.unpriced > 0 && <span className="block text-[11px] text-amber-700">{t('{{count}} بدون سعر', { count: row.unpriced })}</span>}</>,
      total: (sum) => formatAmount(sum.storage),
    },
    { label: t('الخدمات'), cell: (row) => formatAmount(row.services), total: (sum) => formatAmount(sum.services) },
    { label: t('الإجمالي'), cell: (row) => <b>{formatAmount(row.amount)}</b>, total: (sum) => formatAmount(sum.amount) },
  ]
  return <ClientsTable rows={rows} totals={totals} columns={columns} details={(row) => <ContainersTable rows={row.containers} showYard={showYard} showClient={false} owed />} />
}

function ClientsTable<Row extends ClientContainersRow | UnbilledRow, Totals>({ rows, totals, columns, details }: {
  rows: Row[]
  totals: Totals
  columns: Column<Row, Totals>[]
  details: (row: Row) => ReactNode
}) {
  const [open, setOpen] = useState<string[]>([])
  const toggle = (key: string) => setOpen((keys) => (keys.includes(key) ? keys.filter((other) => other !== key) : [...keys, key]))

  return (
    <div className={REPORT_WRAP}>
      <table className={REPORT_TABLE}>
        <thead className={REPORT_HEAD}>
          <tr>
            <th className="px-3 py-2.5 text-start">{t('العميل')}</th>
            {columns.map((column) => <th key={column.label} className="px-3 py-2.5 text-start">{column.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? <tr><td colSpan={columns.length + 1} className={REPORT_EMPTY_CELL}>{t('لا توجد حاويات مطابقة')}</td></tr> : null}
          {rows.map((row) => {
            const isOpen = open.includes(row.client_key)
            return (
              <Fragment key={row.client_key}>
                <tr className={REPORT_ROW}>
                  <td className="min-w-48 px-3 py-2">
                    <button type="button" aria-expanded={isOpen} onClick={() => toggle(row.client_key)} className="flex items-center gap-2 text-start font-medium text-navy-700 hover:underline">
                      <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', !isOpen && '-rotate-90 rtl:rotate-90')} />
                      {clientLabel(row)}
                    </button>
                    {row.is_walk_in && <span className="ms-6 block text-[11px] text-slate-500">{t('عميل نقدي غير مسجل')}</span>}
                  </td>
                  {columns.map((column) => <td key={column.label} className="whitespace-nowrap px-3 py-2">{column.cell(row)}</td>)}
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={columns.length + 1} className="bg-slate-50 p-3">
                      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">{details(row)}</div>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
          {rows.length > 0 && (
            <tr className={REPORT_TOTAL_ROW}>
              <td className="px-3 py-2.5">{t('الإجمالي')} · {t('{{count}} عميل', { count: rows.length })}</td>
              {columns.map((column) => <td key={column.label} className="whitespace-nowrap px-3 py-2.5">{column.total?.(totals)}</td>)}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
