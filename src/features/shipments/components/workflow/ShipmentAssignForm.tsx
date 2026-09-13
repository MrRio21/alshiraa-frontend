import { useState } from 'react'
import { Loader2, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useDepartments } from '@/features/departments/hooks/useDepartments'
import {
  ENTRY_DEPARTMENT_CODE,
  OPERATION_DEPARTMENT_CODE,
} from '@/features/departments/types/department.type'
import { useAssignShipment } from '../../hooks/useClearanceWorkflow'
import { ASSIGNMENT_TYPE_LABELS, ASSIGNMENT_TYPES } from '../../utils/clearanceWorkflowLabels'
import { EmployeeUserSelect } from '../shared/EmployeeUserSelect'
import type { AssignmentType } from '../../types/clearanceWorkflow.type'
import type { Shipment } from '../../types/shipment.type'
import { t } from '@/i18n/t'

interface Props {
  shipment: Shipment
  compact?: boolean
}

export function ShipmentAssignForm({ shipment, compact = false }: Props) {
  const [userId, setUserId] = useState<number | null>(null)
  const [assignmentType, setAssignmentType] = useState<AssignmentType>('manual')
  const { mutate: assign, isPending } = useAssignShipment(shipment.id)
  const canListDepartments = useAuthStore((state) => state.hasPermission('departments.index'))
  const stage = shipment.current_stage
  const departmentCode =
    stage === 'operation'
      ? OPERATION_DEPARTMENT_CODE
      : stage === 'entry'
        ? ENTRY_DEPARTMENT_CODE
        : null
  const { data: departments } = useDepartments(
    { per_page: 200 },
    { enabled: canListDepartments && departmentCode != null }
  )
  const departmentId = departmentCode
    ? (getPaginatedItems(departments).find((department) => department.code === departmentCode)?.id ??
      undefined)
    : undefined

  const handleAssign = () => {
    if (!userId) return
    assign(
      { user_id: userId, assignment_type: assignmentType },
      { onSuccess: () => setUserId(null) }
    )
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {compact ? null : <h3 className="text-sm font-medium text-slate-700">{t('تعيين / إعادة تعيين')}</h3>}
      {departmentCode === OPERATION_DEPARTMENT_CODE ? (
        <p className="text-xs text-slate-500">
          
          {t('عيّن موظفاً من قسم التشغيل ليصبح المسؤول الحالي عن المعاملة.')}
        </p>
      ) : null}
      {departmentCode === ENTRY_DEPARTMENT_CODE ? (
        <p className="text-xs text-slate-500">
          
          {t('في مرحلة الإدخال يجب أن يكون المعيّن موظفاً مؤهلاً في قسم الإدخال.')}
        </p>
      ) : null}
      <div className={`grid grid-cols-1 gap-2 ${compact ? 'sm:grid-cols-[1fr_8.5rem_auto]' : 'md:grid-cols-2'}`}>
        <div>
          <Label>{t('الموظف')}</Label>
          <EmployeeUserSelect
            value={userId}
            onChange={setUserId}
            selectedLabel={shipment.current_assignee?.name}
            departmentId={departmentId}
          />
        </div>
        <div>
          <Label htmlFor={`assignment_type-${shipment.id}`}>{t('نوع التعيين')}</Label>
          <select
            id={`assignment_type-${shipment.id}`}
            className="input mt-1 w-full"
            value={assignmentType}
            onChange={(e) => setAssignmentType(e.target.value as AssignmentType)}
          >
            {ASSIGNMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(ASSIGNMENT_TYPE_LABELS[type])}
              </option>
            ))}
          </select>
        </div>
        {compact ? (
          <div className="flex items-end">
            <Button
              type="button"
              className="btn-primary btn-sm w-full"
              disabled={!userId || isPending}
              onClick={handleAssign}
            >
              {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
              
              {t('تعيين')}
            </Button>
          </div>
        ) : null}
      </div>
      {compact ? null : (
        <Button
          type="button"
          className="btn-primary"
          disabled={!userId || isPending}
          onClick={handleAssign}
        >
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          
          {t('تعيين')}
        </Button>
      )}
    </div>
  )
}
