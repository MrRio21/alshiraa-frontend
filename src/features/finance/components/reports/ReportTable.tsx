import type { ReactNode } from 'react'
import { formatInvoiceMoney } from '../../utils/clientInvoiceDisplay'

interface Column {
  key: string
  header: string
  align?: 'start' | 'end'
}

interface Props {
  columns: Column[]
  rows: Array<Record<string, ReactNode>>
  emptyMessage?: string
}

export function ReportTable({ columns, rows, emptyMessage = 'لا توجد بيانات' }: Props) {
  return (
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className="w-full" dir="rtl">
          <thead>
            <tr className="table-header">
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`table-cell ${column.align === 'end' ? 'text-left' : ''}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="table-cell py-10 text-center text-slate-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={index} className="table-row">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`table-cell ${column.align === 'end' ? 'text-left font-mono' : ''}`}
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
    </div>
  )
}

export function moneyCell(value: string | number | null | undefined) {
  return formatInvoiceMoney(value)
}
