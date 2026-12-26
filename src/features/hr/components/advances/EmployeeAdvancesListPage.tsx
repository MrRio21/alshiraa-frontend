import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { HandCoins, Pencil, Plus, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/EmptyState'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { RegisterCell, RegisterRow, RegisterSkeleton, RegisterTable } from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { TRANSPORT_FILTER_CONTROL, TransportFilterField, TransportListFilters } from '@/features/transport/components/shared/TransportListFilters'
import { t } from '@/i18n/t'
import { useCancelEmployeeAdvance, useEmployeeAdvances } from '../../hooks/useEmployeeAdvances'
import { ADVANCE_STATUS_LABELS } from '../../utils/advanceInstallments'
import type { EmployeeAdvanceStatus } from '../../types/employeeAdvance.types'

const STATUS_TONE: Record<EmployeeAdvanceStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  cancelled: 'bg-slate-100 text-slate-500 ring-slate-200',
}

/** HR: advance requests, newest first. Accounting pays them from payment vouchers. */
export function EmployeeAdvancesListPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<EmployeeAdvanceStatus | ''>('')
  const cancel = useCancelEmployeeAdvance()

  const { data, isLoading } = useEmployeeAdvances({ page, per_page: 15, search: search || undefined, status: status || undefined })
  const advances = getPaginatedItems(data)
  const total = getTotalCount(data)

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('طلبات السلف')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('الطلب يوصل للحسابات على طول، والحسابات بتصرفه من سند الصرف —')} {total} {t('طلب')}
          </p>
        </div>
        {hasPermission('employee-advances.store') ? (
          <Link to="/hr/advances/create">
            <Button>
              <Plus className="ms-2 h-4 w-4" />
              {t('طلب سلفة')}
            </Button>
          </Link>
        ) : null}
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('بحث برقم الطلب أو الموظف...')}
        chips={status ? [{ key: 'status', label: t(ADVANCE_STATUS_LABELS[status]) }] : []}
        onClearChip={() => setStatus('')}
        onReset={() => setStatus('')}
        panelId="employee-advances-filters"
      >
        <TransportFilterField label={t('الحالة')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[160px]')}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as EmployeeAdvanceStatus | '')
              setPage(1)
            }}
          >
            <option value="">{t('الكل')}</option>
            {Object.entries(ADVANCE_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{t(label)}</option>
            ))}
          </select>
        </TransportFilterField>
      </TransportListFilters>

      <RegisterTable
        columns={[
          { key: 'number', label: t('الطلب') },
          { key: 'employee', label: t('الموظف') },
          { key: 'amount', label: t('المبلغ') },
          { key: 'installments', label: t('الأقساط') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && advances.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={6} />
        ) : advances.length === 0 ? (
          <EmptyState title={t('لا توجد طلبات سلف')} icon={HandCoins} colSpan={6} />
        ) : (
          advances.map((advance) => (
            <RegisterRow key={advance.id}>
              <RegisterCell>
                <p className="font-mono text-sm font-semibold text-slate-800" dir="ltr">{advance.number}</p>
                <p className="text-xs text-slate-500">{formatDate(advance.request_date)}</p>
              </RegisterCell>
              <RegisterCell>
                <p className="text-sm font-medium text-slate-800">{advance.employee?.name}</p>
                <p className="font-mono text-xs text-slate-500" dir="ltr">{advance.employee?.employee_number}</p>
              </RegisterCell>
              <RegisterCell>
                <span className="font-mono text-sm font-semibold" dir="ltr">{formatMoney(advance.amount)}</span>
              </RegisterCell>
              <RegisterCell>
                <p className="text-sm text-slate-700">{advance.installments_count} {t('قسط')}</p>
                <p className="text-xs text-slate-500">{t('من')} <span dir="ltr">{formatDate(advance.start_month)}</span></p>
              </RegisterCell>
              <RegisterCell>
                <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1', STATUS_TONE[advance.status])}>
                  {t(ADVANCE_STATUS_LABELS[advance.status])}
                </span>
              </RegisterCell>
              <RegisterCell>
                {advance.status === 'pending' ? (
                  <div className="flex items-center gap-1">
                    {hasPermission('employee-advances.update') ? (
                      <Link to={`/hr/advances/${advance.id}/edit`} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-700" title={t('تعديل')}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                    ) : null}
                    {hasPermission('employee-advances.cancel') ? (
                      <button
                        type="button"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        title={t('إلغاء الطلب')}
                        onClick={() => {
                          if (confirm(`${t('إلغاء طلب السلفة')} ${advance.number}؟`)) cancel.mutate(advance.id)
                        }}
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">—</span>
                )}
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>
    </TransportListPageLayout>
  )
}
