import { Link } from 'react-router-dom'
import { FileClock, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/lib/axios'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { useExpiringContracts } from '../hooks/useEmployeeContracts'
import { formatSalary } from '../utils/hrEnums'
import type { EmployeeContract } from '../types/hr.types'
import { t } from '@/i18n/t'

function employeeLink(contract: EmployeeContract): string {
  const id = contract.employee?.id ?? contract.employee_id
  return contract.employee?.is_driver ? `/hr/drivers/${id}/edit` : `/hr/employees/${id}/edit`
}

/** Contracts ending within three months that have no renewal yet, soonest first. */
export function ExpiringContractsPage() {
  const { data: contracts, isLoading, error } = useExpiringContracts()

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('عقود قاربت على الانتهاء')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          {t('العقود التي تنتهي خلال ثلاثة أشهر ولم يُضف لها عقد تجديد. افتح ملف الموظف وأضف العقد الجديد.')}
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="flex justify-center p-10">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        ) : error ? (
          <p className="p-8 text-center text-sm text-red-600">{getErrorMessage(error)}</p>
        ) : !contracts?.length ? (
          <div className="flex flex-col items-center gap-2 p-10 text-slate-400">
            <FileClock className="h-8 w-8" />
            <p className="text-sm">{t('لا توجد عقود تنتهي خلال الأشهر الثلاثة القادمة')}</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start font-medium">{t('الموظف')}</th>
                <th className="px-4 py-3 text-start font-medium">{t('الصفة الوظيفية')}</th>
                <th className="px-4 py-3 text-start font-medium">{t('رقم العقد')}</th>
                <th className="px-4 py-3 text-start font-medium">{t('تاريخ النهاية')}</th>
                <th className="px-4 py-3 text-start font-medium">{t('المتبقي')}</th>
                <th className="px-4 py-3 text-start font-medium">{t('المرتب الأساسي')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contracts.map((contract) => {
                const days = contract.days_left ?? 0
                return (
                  <tr key={contract.id} data-testid={`expiring-${contract.id}`}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{contract.employee?.name}</div>
                      <div className="text-[11.5px] text-slate-400" dir="ltr">{contract.employee?.employee_number}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{contract.employee?.job_title ?? '—'}</td>
                    <td className="px-4 py-3">{contract.contract_number ?? '—'}</td>
                    <td className="px-4 py-3" dir="ltr">{contract.end_date}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset',
                          days <= 30 ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-amber-50 text-amber-700 ring-amber-200'
                        )}
                      >
                        {days === 0 ? t('ينتهي اليوم') : `${days} ${t('يوم')}`}
                      </span>
                    </td>
                    <td className="px-4 py-3">{formatSalary(contract.basic_salary)}</td>
                    <td className="px-4 py-3 text-end">
                      <Link to={employeeLink(contract)} className="font-medium text-navy-700 hover:underline">
                        {t('تجديد')}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </TransportListPageLayout>
  )
}
