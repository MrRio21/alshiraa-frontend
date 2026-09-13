import { Link } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import {
  formatYardDateTime,
  formatYardMoney,
} from '@/features/yard-entries/utils/yardStay'
import {
  getExitReceiverName,
  getExitStorageAmount,
  type YardExit,
} from '@/features/yard-entries/types/yardExit.type'
import { t } from '@/i18n/t'

export function RecentExitsTable({ exits }: { exits: YardExit[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-4 py-4 sm:px-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LogOut className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">{t('أحدث سجلات الخروج')}</h2>
        </div>
        <Link to="/yard-entries?tab=exited" className="text-sm text-navy-700 hover:underline">
          
          {t('عرض الكل')}
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">{t('سجل الدخول')}</th>
              <th className="table-header-cell">{t('المستلم')}</th>
              <th className="table-header-cell">{t('رسوم التخزين')}</th>
              <th className="table-header-cell">{t('الإجمالي')}</th>
              <th className="table-header-cell">{t('وقت الخروج')}</th>
            </tr>
          </thead>
          <tbody>
            {exits.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  
                  {t('لا توجد عمليات خروج حتى الآن')}
                </td>
              </tr>
            ) : (
              exits.map((exit) => (
                <tr key={exit.id} className="table-row">
                  <td className="table-cell">
                    <Link
                      to={`/yard-entries/${exit.yard_entry_id}`}
                      className="font-medium text-navy-700 hover:underline"
                    >
                      
                      {t('عرض سجل الدخول')}
                    </Link>
                  </td>
                  <td className="table-cell text-slate-600">{getExitReceiverName(exit)}</td>
                  <td className="table-cell text-slate-600">
                    {formatYardMoney(getExitStorageAmount(exit))}
                  </td>
                  <td className="table-cell font-medium text-navy-700">
                    {formatYardMoney(exit.total_amount)}
                  </td>
                  <td className="table-cell text-slate-500" dir="ltr">
                    {formatYardDateTime(exit.exited_at)}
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
