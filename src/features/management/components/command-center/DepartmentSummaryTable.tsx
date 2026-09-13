import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { MANAGEMENT_WORKLOADS_VIEW } from '../../constants/permissions'
import type { DepartmentSummary } from '../../types/management.type'
import { formatAgeMinutes } from '../../utils/aging'
import { sortDepartments } from '../../utils/departments'
import { getDepartmentLabel } from '../../utils/managementLabels'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface DepartmentSummaryTableProps {
  departments: DepartmentSummary[]
}

export function DepartmentSummaryTable({ departments }: DepartmentSummaryTableProps) {
  const rows = sortDepartments(departments)

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-800">{t('ملخص الأقسام')}</h2>
          <p className="text-xs text-slate-500">{t('المعاملات النشطة وما بقي بدون مسؤول في كل قسم')}</p>
        </div>
        <Can permission={MANAGEMENT_WORKLOADS_VIEW}>
          <Link
            to="/management/workloads"
            className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline"
          >
            
            {t('عرض تفاصيل الأحمال')}
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </Can>
      </div>

      {rows.length === 0 ? (
        <div className="px-5 pb-5">
          <p className="text-sm text-slate-500">{t('لا توجد ملخصات أقسام للعرض حاليًا')}</p>
        </div>
      ) : (
      <div className="table-container border-x-0 border-b-0 rounded-none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem]">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('القسم')}</th>
                <th className="table-header-cell">{t('المعاملات النشطة')}</th>
                <th className="table-header-cell">{t('بدون مسؤول')}</th>
                <th className="table-header-cell">{t('أقدم معاملة')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.department} className="table-row">
                  <td className="table-cell font-medium text-slate-800">
                    {getDepartmentLabel(row.department, row.name_ar, row.name_en)}
                  </td>
                  <td className="table-cell tabular-nums">
                    {row.active_shipments.toLocaleString(getDateLocale())}
                  </td>
                  <td className="table-cell tabular-nums">
                    {row.unassigned_shipments.toLocaleString(getDateLocale())}
                  </td>
                  <td className="table-cell">
                    {row.active_shipments > 0 ? formatAgeMinutes(row.oldest_age_minutes) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </section>
  )
}
