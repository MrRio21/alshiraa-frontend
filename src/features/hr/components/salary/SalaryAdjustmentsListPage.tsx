import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Lock, Pencil, Plus, Trash2, WalletCards } from 'lucide-react'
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
import { useDeleteSalaryAdjustment, useSalaryAdjustments } from '../../hooks/useSalaryAdjustments'
import { SALARY_ADJUSTMENT_KIND_LABELS, type SalaryAdjustmentKind } from '../../types/salaryAdjustment.types'
import { SalaryAdjustmentDialog, type SalaryAdjustmentDialogState } from './SalaryAdjustmentDialog'

function currentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/** HR: monthly salary additions and deductions; payroll in accounting reads them and locks the paid month. */
export function SalaryAdjustmentsListPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [month, setMonth] = useState(currentMonth())
  const [kind, setKind] = useState<SalaryAdjustmentKind | ''>('')
  const [dialog, setDialog] = useState<SalaryAdjustmentDialogState>(null)
  const remove = useDeleteSalaryAdjustment()

  const { data, isLoading } = useSalaryAdjustments({ page, per_page: 15, search: search || undefined, month: month || undefined, kind: kind || undefined })
  const rows = getPaginatedItems(data)
  const total = getTotalCount(data)

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('إضافات وخصومات المرتب')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('تُدرج في مسير المرتبات، وتُقفل عند صرف مرتب الشهر —')} {total} {t('بند')}
          </p>
        </div>
        {hasPermission('salary-adjustments.store') ? (
          <Button onClick={() => setDialog({ adjustment: null, month: month || currentMonth() })}>
            <Plus className="ms-2 h-4 w-4" />
            {t('إضافة بند')}
          </Button>
        ) : null}
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('بحث بالموظف أو البند...')}
        chips={kind ? [{ key: 'kind', label: t(SALARY_ADJUSTMENT_KIND_LABELS[kind]) }] : []}
        onClearChip={() => setKind('')}
        onReset={() => {
          setKind('')
          setMonth(currentMonth())
        }}
        panelId="salary-adjustments-filters"
      >
        <TransportFilterField label={t('الشهر')}>
          <input
            type="month"
            dir="ltr"
            aria-label={t('الشهر')}
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[170px]')}
            value={month}
            onChange={(event) => {
              setMonth(event.target.value)
              setPage(1)
            }}
          />
        </TransportFilterField>
        <TransportFilterField label={t('النوع')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[140px]')}
            value={kind}
            onChange={(event) => {
              setKind(event.target.value as SalaryAdjustmentKind | '')
              setPage(1)
            }}
          >
            <option value="">{t('الكل')}</option>
            {Object.entries(SALARY_ADJUSTMENT_KIND_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{t(label)}</option>
            ))}
          </select>
        </TransportFilterField>
      </TransportListFilters>

      <RegisterTable
        columns={[
          { key: 'employee', label: t('الموظف') },
          { key: 'month', label: t('الشهر') },
          { key: 'title', label: t('البند') },
          { key: 'amount', label: t('المبلغ') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && rows.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={5} />
        ) : rows.length === 0 ? (
          <EmptyState title={t('لا توجد بنود على المرتبات')} icon={WalletCards} colSpan={5} />
        ) : (
          rows.map((row) => (
            <RegisterRow key={row.id}>
              <RegisterCell>
                <p className="text-sm font-medium text-slate-800">{row.employee?.name}</p>
                <p className="font-mono text-xs text-slate-500" dir="ltr">{row.employee?.employee_number}</p>
              </RegisterCell>
              <RegisterCell>
                <span className="font-mono text-sm" dir="ltr">{formatDate(row.month)}</span>
              </RegisterCell>
              <RegisterCell>
                <span
                  className={cn(
                    'me-2 inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1',
                    row.kind === 'addition' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200'
                  )}
                >
                  {t(SALARY_ADJUSTMENT_KIND_LABELS[row.kind])}
                </span>
                <span className="text-sm text-slate-700">{row.title}</span>
                {row.notes ? <p className="text-xs text-slate-500">{row.notes}</p> : null}
              </RegisterCell>
              <RegisterCell>
                <span className={cn('font-mono text-sm font-semibold', row.kind === 'deduction' && 'text-red-600')} dir="ltr">
                  {row.kind === 'deduction' ? '−' : '+'}
                  {formatMoney(row.amount)}
                </span>
              </RegisterCell>
              <RegisterCell actions>
                {row.locked ? (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500" title={t('مرتب الشهر اتصرف')}>
                    <Lock className="h-3.5 w-3.5" />
                    {t('اتصرف')}
                  </span>
                ) : (
                  <div className="flex items-center gap-1">
                    {hasPermission('salary-adjustments.update') ? (
                      <button
                        type="button"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-700"
                        title={t('تعديل')}
                        onClick={() => setDialog({ adjustment: row, month: row.month })}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    ) : null}
                    {hasPermission('salary-adjustments.destroy') ? (
                      <button
                        type="button"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        title={t('حذف')}
                        onClick={() => {
                          if (confirm(`${t('حذف البند')} «${row.title}»؟`)) remove.mutate(row.id)
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                )}
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>

      <SalaryAdjustmentDialog state={dialog} onClose={() => setDialog(null)} />
    </TransportListPageLayout>
  )
}
