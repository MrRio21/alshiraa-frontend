import { REPORT_EMPTY_CELL, REPORT_HEAD, REPORT_ROW, REPORT_TABLE, REPORT_TOTAL_ROW, REPORT_WRAP } from '@/features/accounting/components/shared/reportStyles'
import { t } from '@/i18n/t'
import { formatDate } from '@/lib/formatDate'
import type { MovementTotals } from '../types/yardReport.type'

/** One row per day something came in or left. */
export function MovementTable({ rows, totals }: { rows: (MovementTotals & { date: string })[]; totals: MovementTotals }) {
  return (
    <div className={REPORT_WRAP}>
      <table className={REPORT_TABLE}>
        <thead className={REPORT_HEAD}>
          <tr>{[t('التاريخ'), t('أول اليوم'), t('دخول'), t('خروج'), t('آخر اليوم')].map((label) => <th key={label} className="px-3 py-2.5 text-start">{label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 ? <tr><td colSpan={5} className={REPORT_EMPTY_CELL}>{t('لا توجد حركة في هذه الفترة')}</td></tr> : null}
          {rows.map((row) => (
            <tr key={row.date} className={REPORT_ROW}>
              <td className="px-3 py-2"><bdi dir="ltr">{formatDate(row.date)}</bdi></td>
              <td className="px-3 py-2">{row.opening}</td>
              <td className="px-3 py-2 font-semibold text-emerald-700">{row.in || '—'}</td>
              <td className="px-3 py-2 font-semibold text-amber-700">{row.out || '—'}</td>
              <td className="px-3 py-2 font-semibold">{row.closing}</td>
            </tr>
          ))}
          <tr className={REPORT_TOTAL_ROW}>
            <td className="px-3 py-2.5">{t('الفترة كلها')}</td>
            <td className="px-3 py-2.5">{totals.opening}</td>
            <td className="px-3 py-2.5">{totals.in}</td>
            <td className="px-3 py-2.5">{totals.out}</td>
            <td className="px-3 py-2.5">{totals.closing}</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
