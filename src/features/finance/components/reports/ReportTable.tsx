import type { ReactNode } from 'react'
import { formatInvoiceMoney } from '../../utils/clientInvoiceDisplay'
import { t } from '@/i18n/t'

export interface ReportColumn {
  key: string
  header: string
  align?: 'start' | 'end' | 'center'
  /** Emphasize debit/credit money columns. */
  money?: boolean
  /** Visual hint: debit (مدين) or credit (دائن). */
  moneyTone?: 'debit' | 'credit' | 'balance'
  widthClassName?: string
}

interface Props {
  columns: ReportColumn[]
  rows: Array<Record<string, ReactNode>>
  emptyMessage?: string
  footer?: ReactNode
  maxHeightClassName?: string
  /** Optional title band above the register (e.g. قسم الأصول). */
  title?: string
  /** Subtitle under the title (period / account name). */
  subtitle?: string
}

function moneyToneClass(tone?: ReportColumn['moneyTone']) {
  if (tone === 'debit') return 'bg-[#f8ecec]'
  if (tone === 'credit') return 'bg-[#eef5ee]'
  if (tone === 'balance') return 'bg-[#eef2f7]'
  return 'bg-slate-100'
}

function cellAlign(column: ReportColumn) {
  if (column.align === 'center') return 'text-center'
  if (column.align === 'end' || column.money) return 'text-left'
  return 'text-right'
}

/**
 * Classical Arabic accounting ledger table:
 * full cell grid, double-ruled footer, debit/credit column shading.
 */
export function ReportTable({
  columns,
  rows,
  emptyMessage = t('لا توجد قيود'),
  footer,
  maxHeightClassName = 'max-h-[min(60vh,36rem)]',
  title,
  subtitle,
}: Props) {
  return (
    <div className="overflow-hidden border-2 border-slate-900 bg-white shadow-sm">
      {title ? (
        <div className="border-b-2 border-slate-900 bg-slate-900 px-4 py-2.5 text-center">
          <div className="text-sm font-bold tracking-wide text-white">{title}</div>
          {subtitle ? (
            <div className="mt-0.5 text-xs font-medium text-slate-300">{subtitle}</div>
          ) : null}
        </div>
      ) : null}

      <div className={`overflow-auto ${maxHeightClassName}`}>
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`border border-slate-800 px-2.5 py-2 font-bold text-slate-900 ${cellAlign(column)} ${
                    column.money
                      ? moneyToneClass(column.moneyTone)
                      : 'bg-slate-200'
                  } ${column.widthClassName ?? ''}`}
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
                  className="border border-slate-700 px-3 py-12 text-center text-slate-500"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`border border-slate-700 px-2.5 py-1.5 text-slate-900 ${cellAlign(column)} ${
                        column.money
                          ? `font-mono tabular-nums ${moneyToneClass(column.moneyTone)}`
                          : ''
                      } ${column.widthClassName ?? ''}`}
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
