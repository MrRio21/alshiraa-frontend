import { Link } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import {
  ENTRY_STATUS_COLORS,
  ENTRY_STATUS_LABELS,
  getEntryCargoLabel,
  getEntryYardName,
  type YardEntry,
  type YardEntryStatus,
} from '@/features/yard-entries/types/yardEntry.type'
import { formatYardDateTime } from '@/features/yard-entries/utils/yardStay'
import { t } from '@/i18n/t'

export function RecentEntriesTable({ entries }: { entries: YardEntry[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-4 py-4 sm:px-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">{t('أحدث سجلات الدخول')}</h2>
        </div>
        <Link to="/yard-entries" className="text-sm text-navy-700 hover:underline">
          
          {t('عرض الكل')}
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">{t('رقم الدخول')}</th>
              <th className="table-header-cell">{t('الساحة')}</th>
              <th className="table-header-cell">{t('الحاوية / الحمولة')}</th>
              <th className="table-header-cell">{t('الحالة')}</th>
              <th className="table-header-cell">{t('وقت الدخول')}</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  
                  {t('لا توجد عمليات دخول حتى الآن')}
                </td>
              </tr>
            ) : (
              entries.map((entry) => (
                <tr key={entry.id} className="table-row">
                  <td className="table-cell">
                    <Link
                      to={`/yard-entries/${entry.id}`}
                      className="font-mono font-medium text-navy-700 hover:underline"
                      dir="ltr"
                    >
                      {entry.entry_number}
                    </Link>
                  </td>
                  <td className="table-cell text-slate-600">{getEntryYardName(entry)}</td>
                  <td className="table-cell text-slate-600 max-w-[160px] truncate">
                    {getEntryCargoLabel(entry)}
                  </td>
                  <td className="table-cell">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        ENTRY_STATUS_COLORS[entry.status as YardEntryStatus] ?? ''
                      }`}
                    >
                      {t(ENTRY_STATUS_LABELS[entry.status as YardEntryStatus]) ?? entry.status}
                    </span>
                  </td>
                  <td className="table-cell text-slate-500" dir="ltr">
                    {formatYardDateTime(entry.entered_at)}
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
