import { Link } from 'react-router-dom'
import { REPORT_EMPTY_CELL, REPORT_HEAD, REPORT_ROW, REPORT_TABLE } from '@/features/accounting/components/shared/reportStyles'
import { formatAmount } from '@/features/accounting/components/shared/formatAmount'
import { ExitStateBadge } from '@/features/yard-entries/components/ExitStateBadge'
import { CONTAINER_LOAD_LABELS } from '@/features/yards/types/yardMap.type'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { formatDate } from '@/lib/formatDate'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { clientLabel } from '../utils/clientLabel'
import type { ReportContainer, UnbilledContainer } from '../types/yardReport.type'

/** Containers one by one; `owed` shows what each owes instead of when it should leave. */
export function ContainersTable({ rows, showYard, showClient = true, owed = false }: {
  rows: (ReportContainer | UnbilledContainer)[]
  showYard: boolean
  showClient?: boolean
  owed?: boolean
}) {
  const opensEntry = useAuthStore((state) => state.hasPermission('yard-entries.show'))
  const headers = [
    t('الحاوية'), t('النوع'), ...(showClient ? [t('العميل')] : []), ...(showYard ? [t('الساحة')] : []), t('المكان'), t('رقم البيان'), t('تاريخ الدخول'), t('الأيام'),
    ...(owed ? [t('التخزين'), t('الخدمات'), t('الإجمالي')] : [t('الخروج المتوقع'), t('التأخير'), t('الحالة')]),
  ]

  return (
    <table className={REPORT_TABLE}>
      <thead className={REPORT_HEAD}>
        <tr>{headers.map((label) => <th key={label} className="px-3 py-2.5 text-start">{label}</th>)}</tr>
      </thead>
      <tbody>
        {rows.length === 0 ? <tr><td colSpan={headers.length} className={REPORT_EMPTY_CELL}>{t('لا توجد حاويات مطابقة')}</td></tr> : null}
        {rows.map((row) => {
          const name = row.cargo || row.entry_number
          const type = localizedName({ name_ar: row.container_type_ar, name_en: row.container_type_en })
          return (
            <tr key={row.id} className={REPORT_ROW}>
              <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-800">
                {opensEntry ? <Link to={`/yard-entries/${row.id}`} className="text-navy-700 hover:underline"><bdi>{name}</bdi></Link> : <bdi>{name}</bdi>}
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                {[row.container_type_ar || row.container_type_en ? type : null, row.container_load ? t(CONTAINER_LOAD_LABELS[row.container_load]) : null].filter(Boolean).join(' · ') || '—'}
              </td>
              {showClient && <td className="min-w-36 px-3 py-2">{clientLabel(row)}</td>}
              {showYard && <td className="whitespace-nowrap px-3 py-2 text-slate-600">{localizedName({ name_ar: row.yard_name_ar, name_en: row.yard_name_en })}</td>}
              <td className="whitespace-nowrap px-3 py-2"><bdi dir="ltr">{row.place ?? '—'}</bdi></td>
              <td className="whitespace-nowrap px-3 py-2"><bdi dir="ltr">{row.bayan_number ?? '—'}</bdi></td>
              <td className="whitespace-nowrap px-3 py-2"><bdi dir="ltr">{formatDate(row.entered_at)}</bdi></td>
              <td className="px-3 py-2 font-semibold">{row.days}</td>
              {owed && 'amount' in row ? (
                <>
                  <td className="whitespace-nowrap px-3 py-2">{row.storage === null ? <span className="text-xs text-amber-700">{t('بدون سعر')}</span> : formatAmount(row.storage)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{formatAmount(row.services)}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-semibold">{formatAmount(row.amount)}</td>
                </>
              ) : (
                <>
                  <td className="whitespace-nowrap px-3 py-2"><bdi dir="ltr">{formatDate(row.expected_exit_at)}</bdi></td>
                  <td className={cn('whitespace-nowrap px-3 py-2', row.overdue_days > 0 ? 'font-semibold text-red-600' : 'text-slate-400')}>
                    {row.overdue_days > 0 ? t('{{days}} يوم', { days: row.overdue_days }) : '—'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    {row.exit_state ? <ExitStateBadge state={row.exit_state} /> : <span className="text-slate-600">{t('داخل الساحة')}</span>}
                  </td>
                </>
              )}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
