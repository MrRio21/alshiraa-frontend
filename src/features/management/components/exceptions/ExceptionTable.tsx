import { Link } from 'react-router-dom'
import { Can } from '@/components/shared/Can'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { hideCols } from '@/components/shared/listTableVisibility'
import type { ManagementException } from '../../types/management.type'
import { formatAgeMinutes } from '../../utils/aging'
import {
  getExceptionReasonLabel,
  getExceptionTitle,
  getStageLabel,
} from '../../utils/managementLabels'
import { REPRESENTATIVE_COVERAGE_MISMATCH_REVIEW_NOTE } from '@/features/shipments/utils/representativeAssignment'
import { SeverityBadge } from './SeverityBadge'
import { t } from '@/i18n/t'

interface ExceptionTableProps {
  items: ManagementException[]
  isLoading: boolean
}

export function ExceptionTable({ items, isLoading }: ExceptionTableProps) {
  return (
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className={`w-full table-sticky-actions ${hideCols({ 3: 'lg', 4: 'lg', 5: 'xl', 6: 'lg', 8: 'xl' })}`}>
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">{t('الحالة')}</th>
              <th className="table-header-cell">{t('الشحنة')}</th>
              <th className="table-header-cell">{t('العميل')}</th>
              <th className="table-header-cell">{t('المرحلة')}</th>
              <th className="table-header-cell">{t('المسؤول')}</th>
              <th className="table-header-cell">{t('العمر')}</th>
              <th className="table-header-cell">{t('الخطورة')}</th>
              <th className="table-header-cell">{t('السبب')}</th>
              <th className="table-header-cell">{t('إجراء')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableSkeleton rows={8} cols={8} />
            ) : items.length === 0 ? (
              <EmptyState
                title={t('لا توجد حالات تحتاج إلى تدخل حاليًا')}
                description={t('لا توجد تنبيهات مطابقة للفلاتر المحددة')}
                colSpan={9}
              />
            ) : (
              items.map((item) => (
                <tr key={`${item.code}-${item.shipment_id}`} className="table-row">
                  <td className="table-cell whitespace-normal font-medium text-slate-800">
                    <div className="space-y-1">
                      <p>{getExceptionTitle(item.code)}</p>
                      {item.code === 'REPRESENTATIVE_COVERAGE_MISMATCH' ? (
                        <p className="text-xs font-normal text-amber-700">
                          {REPRESENTATIVE_COVERAGE_MISMATCH_REVIEW_NOTE}
                        </p>
                      ) : null}
                    </div>
                  </td>
                  <td className="table-cell">
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {item.shipment_reference || `#${item.shipment_id}`}
                      </span>
                      {item.bl_number && (
                        <span className="text-xs text-slate-400">{item.bl_number}</span>
                      )}
                    </div>
                  </td>
                  <td className="table-cell whitespace-normal">{item.client?.name || '—'}</td>
                  <td className="table-cell">{getStageLabel(item.current_stage)}</td>
                  <td className="table-cell whitespace-normal">
                    {item.assignee ? (
                      <Can
                        permission="users.show"
                        fallback={<span>{item.assignee.name}</span>}
                      >
                        <Link
                          to={`/users/${item.assignee.id}`}
                          className="text-navy-700 hover:underline"
                        >
                          {item.assignee.name}
                        </Link>
                      </Can>
                    ) : (
                      <span className="text-slate-400">{t('بدون مسؤول')}</span>
                    )}
                  </td>
                  <td className="table-cell">{formatAgeMinutes(item.age_minutes)}</td>
                  <td className="table-cell">
                    <SeverityBadge severity={item.severity} />
                  </td>
                  <td className="table-cell whitespace-normal text-slate-500">
                    {getExceptionReasonLabel(item.reason)}
                  </td>
                  <td className="table-cell">
                    <Link
                      to={`/shipments/${item.shipment_id}`}
                      className="text-sm font-medium text-navy-700 hover:underline"
                    >
                      
                      {t('فتح الشحنة')}
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
