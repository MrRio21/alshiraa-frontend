import { useState } from 'react'
import { Loader2, UserPlus } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  useAssignShipment,
  useShipmentAssignmentHistory,
} from '../../hooks/useClearanceWorkflow'
import { ASSIGNMENT_TYPE_LABELS, ASSIGNMENT_TYPES } from '../../utils/clearanceWorkflowLabels'
import { STAGE_LABELS } from '../../utils/shipmentLabels'
import { EmployeeUserSelect } from '../shared/EmployeeUserSelect'
import type { AssignmentType } from '../../types/clearanceWorkflow.type'
import type { Shipment, ShipmentStage } from '../../types/shipment.type'

interface ShipmentAssignmentSectionProps {
  shipment: Shipment
  enabled?: boolean
}

export function ShipmentAssignmentSection({
  shipment,
  enabled = true,
}: ShipmentAssignmentSectionProps) {
  const [userId, setUserId] = useState<number | null>(null)
  const [assignmentType, setAssignmentType] = useState<AssignmentType>('manual')

  const { data: history, isLoading } = useShipmentAssignmentHistory(shipment.id, enabled)
  const { mutate: assign, isPending } = useAssignShipment(shipment.id)

  const handleAssign = () => {
    if (!userId) return
    assign(
      { user_id: userId, assignment_type: assignmentType },
      { onSuccess: () => setUserId(null) }
    )
  }

  return (
    <div className="card p-6 space-y-4">
      <div>
        <h2 className="font-semibold text-slate-800">التعيين الحالي</h2>
        <p className="text-sm text-slate-600 mt-1">
          المسؤول: {shipment.current_assignee?.name ?? '—'}
        </p>
        <p className="text-sm text-slate-500">
          مسؤول متابعة العميل: {shipment.client_follow_up_user?.name ?? '—'}
        </p>
      </div>

      <Can permission="shipment-assignments.store">
        {shipment.current_stage !== 'operation' && shipment.current_stage !== 'entry' && (
        <div className="border-t border-slate-100 pt-4 space-y-3">
          <h3 className="text-sm font-medium text-slate-700">تعيين / إعادة تعيين</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>الموظف</Label>
              <EmployeeUserSelect
                value={userId}
                onChange={setUserId}
                selectedLabel={shipment.current_assignee?.name}
              />
            </div>
            <div>
              <Label htmlFor="assignment_type">نوع التعيين</Label>
              <select
                id="assignment_type"
                className="input w-full mt-1"
                value={assignmentType}
                onChange={(e) => setAssignmentType(e.target.value as AssignmentType)}
              >
                {ASSIGNMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {ASSIGNMENT_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Button
            type="button"
            className="btn-primary"
            disabled={!userId || isPending}
            onClick={handleAssign}
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            تعيين
          </Button>
        </div>
        )}
      </Can>

      <Can permission="shipment-assignments.index">
        <div className="border-t border-slate-100 pt-4">
          <h3 className="text-sm font-medium text-slate-700 mb-2">سجل التعيين</h3>
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
          ) : !history?.length ? (
            <p className="text-sm text-slate-500">لا يوجد سجل</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {history.map((log) => (
                <li key={log.id} className="border border-slate-100 rounded-md p-3">
                  <p>
                    {log.from_user?.name ?? '—'} → {log.to_user?.name ?? '—'}
                  </p>
                  <p className="text-slate-500">
                    {log.stage
                      ? STAGE_LABELS[log.stage as ShipmentStage] ?? log.stage
                      : '—'}{' '}
                    · {ASSIGNMENT_TYPE_LABELS[log.assignment_type]} ·{' '}
                    {log.started_at
                      ? new Date(log.started_at).toLocaleString('ar-SA')
                      : '—'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Can>
    </div>
  )
}
