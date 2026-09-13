import type { ReactNode } from 'react'
import { formatInvoiceMoney } from '../../utils/clientInvoiceDisplay'
import { t } from '@/i18n/t'

interface Column {
  key: string
  header: string
  align?: 'start' | 'end'
  /** Emphasize debit/credit money columns. */
  money?: boolean
}

interface Props {
  columns: Column[]
  rows: Array<Record<string, ReactNode>>
  emptyMessage?: string
  footer?: ReactNode
  maxHeightClassName?: string
  /** Optional title band above the register (e.g. قسم الأصول). */
  title?: string
}

export function ReportTable({
  columns,
  rows,
  emptyMessage = t('لا توجد قيود'),
  footer,
  maxHeightClassName = 'max-h-[min(52vh,30rem)]',
  title,
}: Props) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 bg-[#f8faf8] shadow-sm">
      {title ? (
        <div className="border-b border-slate-300 bg-navy-800 px-4 py-2 text-sm font-bold text-white">
          {title}
        </div>
      ) : null}

      <div className={`overflow-auto ${maxHeightClassName}`}>
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="border-b-2 border-slate-800 bg-slate-100">
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`whitespace-nowrap px-3 py-2.5 font-bold text-slate-900 ${
                    column.align === 'end' || column.money ? 'text-left' : 'text-right'
                  } ${column.money ? 'bg-slate-200/80' : ''}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-3 py-12 text-center text-slate-500"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr
                  key={index}
                  className={`border-b border-slate-200 ${
                    index % 2 === 0 ? 'bg-white' : 'bg-[#f3f6f3]'
                  }`}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`px-3 py-2 text-slate-800 ${
                        column.align === 'end' || column.money
                          ? 'text-left font-mono tabular-nums'
                          : 'text-right'
                      } ${column.money ? 'bg-emerald-50/40' : ''}`}
                    >
                      {row[column.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {footer ? (
        <div className="border-t-[3px] border-double border-slate-900 bg-amber-50 px-4 py-3">
          {footer}
        </div>
      ) : null}
    </div>
  )
}

export function moneyCell(value: string | number | null | undefined) {
  return formatInvoiceMoney(value)
}
