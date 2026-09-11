import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Can } from '@/components/shared/Can'
import { getErrorMessage } from '@/lib/axios'
import { useManagementWorkloads } from '../hooks/useManagementWorkloads'
import { ACTIVE_SHIPMENT_STAGES, type DepartmentSummary, type WorkloadEmployee } from '../types/management.type'
import { formatAgeMinutes } from '../utils/aging'
import { sortDepartments } from '../utils/departments'
import { getDepartmentLabel, getStageLabel } from '../utils/managementLabels'
import { sortEmployees } from '../utils/workloads'
import { ManagementEmptyState, ManagementErrorState, ManagementSkeleton } from './shared/ManagementState'
import { hideCols } from '@/components/shared/listTableVisibility'

function StageBreakdown({ employee }: { employee: WorkloadEmployee }) {
  const parts = ACTIVE_SHIPMENT_STAGES
    .map((stage) => {
      const count = employee.by_stage[stage] ?? 0
      return count > 0 ? `${getStageLabel(stage)} ${count.toLocaleString('ar-SA')}` : null
    })
    .filter(Boolean)

  return <span className="text-xs text-slate-500">{parts.join(' · ') || 'لا توجد معاملات نشطة'}</span>
}

function DepartmentStrip({
  departments,
  selected,
  onSelect,
}: {
  departments: DepartmentSummary[]
  selected: string
  onSelect: (code: string) => void
}) {
  const rows = sortDepartments(departments)

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {rows.map((department) => {
        const active = selected === department.department
        return (
          <button
            key={department.department}
            type="button"
            onClick={() => onSelect(department.department)}
            className={`min-w-[10rem] rounded-xl border px-3 py-3 text-right transition-colors ${
              active ? 'border-navy-200 bg-navy-50' : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <p className="text-sm font-semibold text-slate-800">
              {getDepartmentLabel(department.department, department.name_ar, department.name_en)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {department.active_employees.toLocaleString('ar-SA')} موظف نشط ·{' '}
              {department.active_shipments.toLocaleString('ar-SA')} معاملة
            </p>
            <p className="text-xs text-slate-500">
              بدون مسؤول {department.unassigned_shipments.toLocaleString('ar-SA')}
              {department.active_shipments > 0
                ? ` · أقدم ${formatAgeMinutes(department.oldest_age_minutes)}`
                : ''}
            </p>
          </button>
        )
      })}
    </div>
  )
}

export function WorkloadsPage() {
  const query = useManagementWorkloads()
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null)

  const departments = useMemo(
    () => sortDepartments(query.data?.departments ?? []),
    [query.data?.departments]
  )

  const currentDepartment = selectedDepartment ?? departments[0]?.department ?? ''

  const employees = useMemo(() => {
    const all = query.data?.employees ?? []
    const scoped = currentDepartment
      ? all.filter((employee) => (employee.department.code ?? '') === currentDepartment)
      : all
    return sortEmployees(scoped)
  }, [query.data?.employees, currentDepartment])

  if (query.isLoading) {
    return <ManagementSkeleton rows={8} />
  }

  if (query.isError || !query.data) {
    return (
      <ManagementErrorState
        message={getErrorMessage(query.error, 'تعذر تحميل أحمال العمل')}
        onRetry={() => void query.refetch()}
      />
    )
  }

  if (departments.length === 0 && query.data.employees.length === 0) {
    return (
      <ManagementEmptyState
        title="لا توجد أحمال عمل للعرض"
        description="لم يُرجع النظام أقسامًا أو موظفين في نطاق المتابعة الحالي"
      />
    )
  }

  return (
    <div className="space-y-5" dir="rtl">
      <header>
        <h1 className="text-xl font-bold text-slate-800">أحمال العمل</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          توزيع المعاملات على الأقسام والموظفين لمتابعة السعة التشغيلية، وليس لتقييم الأداء
        </p>
      </header>

      <DepartmentStrip
        departments={departments}
        selected={currentDepartment}
        onSelect={setSelectedDepartment}
      />

      {employees.length === 0 ? (
        <ManagementEmptyState
          title="لا يوجد موظفون في هذا القسم"
          description="القسم ظاهر في الملخص لكن لا توجد سجلات موظفين مطابقة حاليًا"
        />
      ) : (
        <div className="table-container">
          <div className="overflow-x-auto">
            <table className={`w-full ${hideCols({ 2: 'lg', 4: 'xl', 5: 'lg', 6: 'xl' })}`}>
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">الموظف</th>
                  <th className="table-header-cell">القسم</th>
                  <th className="table-header-cell">المعاملات المسندة</th>
                  <th className="table-header-cell">توزيع المراحل</th>
                  <th className="table-header-cell">أقدم معاملة</th>
                  <th className="table-header-cell">أُغلقت اليوم</th>
                  <th className="table-header-cell">تحتاج متابعة</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((employee) => {
                  const inactiveWithWork = !employee.is_active && employee.active_assigned_shipments > 0
                  return (
                    <tr
                      key={employee.user_id}
                      className={`table-row ${inactiveWithWork ? 'bg-amber-50/80 hover:bg-amber-50' : ''}`}
                    >
                      <td className="table-cell whitespace-normal">
                        <div className="flex flex-col gap-1">
                          <Can
                            permission="users.show"
                            fallback={<span className="font-medium text-slate-800">{employee.name}</span>}
                          >
                            <Link
                              to={`/users/${employee.user_id}`}
                              className="font-medium text-navy-700 hover:underline"
                            >
                              {employee.name}
                            </Link>
                          </Can>
                          {inactiveWithWork && (
                            <span className="text-xs font-medium text-amber-800">
                              غير نشط — ما زالت لديه {employee.active_assigned_shipments.toLocaleString('ar-SA')} معاملات مسندة
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="table-cell">
                        {getDepartmentLabel(
                          employee.department.code,
                          employee.department.name_ar,
                          employee.department.name_en
                        )}
                      </td>
                      <td className="table-cell tabular-nums">
                        {employee.active_assigned_shipments.toLocaleString('ar-SA')}
                      </td>
                      <td className="table-cell whitespace-normal">
                        <StageBreakdown employee={employee} />
                      </td>
                      <td className="table-cell">
                        {employee.active_assigned_shipments > 0 ? (
                          employee.oldest_shipment_id ? (
                            <Link
                              to={`/shipments/${employee.oldest_shipment_id}`}
                              className="text-navy-700 hover:underline"
                            >
                              {formatAgeMinutes(employee.oldest_age_minutes)}
                            </Link>
                          ) : (
                            formatAgeMinutes(employee.oldest_age_minutes)
                          )
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="table-cell tabular-nums">
                        {employee.completed_today.toLocaleString('ar-SA')}
                      </td>
                      <td className="table-cell tabular-nums">
                        {employee.aging_attention_count.toLocaleString('ar-SA')}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
