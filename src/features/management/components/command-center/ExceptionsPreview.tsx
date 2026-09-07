import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import type { ManagementException } from '../../types/management.type'
import { formatAgeMinutes } from '../../utils/aging'
import { getExceptionTitle, getStageLabel } from '../../utils/managementLabels'
import { SeverityBadge } from '../exceptions/SeverityBadge'
import { ManagementEmptyState } from '../shared/ManagementState'

interface ExceptionsPreviewProps {
  items: ManagementException[]
  total: number
}

export function ExceptionsPreview({ items, total }: ExceptionsPreviewProps) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-800">حالات تحتاج تدخلاً</h2>
          <p className="text-xs text-slate-500">أعلى الحالات أولوية حسب الخطورة والعمر</p>
        </div>
        <Link
          to="/management/exceptions"
          className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline"
        >
          عرض جميع الحالات
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>

      {items.length === 0 ? (
        <ManagementEmptyState
          tone="positive"
          title="لا توجد حالات تحتاج إلى تدخل حاليًا"
          description="العمليات تسير دون تنبيهات مفتوحة في هذه اللحظة"
        />
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item) => (
            <div
              key={`${item.code}-${item.shipment_id}`}
              className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">{getExceptionTitle(item.code)}</p>
                <p className="truncate text-xs text-slate-500">
                  {[
                    item.shipment_reference || `شحنة #${item.shipment_id}`,
                    item.client?.name,
                    getStageLabel(item.current_stage),
                    item.assignee?.name ?? 'بدون مسؤول',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500">{formatAgeMinutes(item.age_minutes)}</span>
                <SeverityBadge severity={item.severity} />
                <Link
                  to={`/shipments/${item.shipment_id}`}
                  className="text-xs font-medium text-navy-700 hover:underline"
                >
                  فتح
                </Link>
              </div>
            </div>
          ))}
          {total > items.length && (
            <p className="pt-3 text-xs text-slate-400">
              يُعرض {items.length.toLocaleString('ar-SA')} من أصل {total.toLocaleString('ar-SA')} حالة
            </p>
          )}
        </div>
      )}
    </section>
  )
}
