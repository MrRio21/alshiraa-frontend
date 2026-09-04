import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { hasRepresentativeQueuePrivilegedRole } from '../../utils/representativeQueue'
import {
  useShipmentAssignmentHistory,
} from '../../hooks/useClearanceWorkflow'
import { ASSIGNMENT_TYPE_LABELS } from '../../utils/clearanceWorkflowLabels'
import { STAGE_LABELS } from '../../utils/shipmentLabels'
import { ShipmentAssignForm } from './ShipmentAssignForm'
import type { Shipment, ShipmentStage } from '../../types/shipment.type'

interface ShipmentAssignmentSectionProps {
  shipment: Shipment
  enabled?: boolean
}

export function canShowShipmentAssignForm(
  shipment: Pick<Shipment, 'current_stage'>,
  isPrivileged: boolean
): boolean {
  const lockedStage = shipment.current_stage === 'operation' || shipment.current_stage === 'entry'
  return !lockedStage || isPrivileged
}

export function ShipmentAssignmentSection({
  shipment,
  enabled = true,
}: ShipmentAssignmentSectionProps) {
  const user = useAuthStore((state) => state.user)
  const isPrivileged = hasRepresentativeQueuePrivilegedRole(user)
  const showAssignForm = canShowShipmentAssignForm(shipment, isPrivileged)

  const { data: history, isLoading } = useShipmentAssignmentHistory(shipment.id, enabled)

  return (
    <div className="card space-y-4 p-5">
      <div>
        <h2 className="font-semibold text-slate-800">التعيين الحالي</h2>
        <p className="mt-1 text-sm text-slate-600">
          المسؤول: {shipment.current_assignee?.name ?? '—'}
        </p>
        <p className="text-sm text-slate-500">
          مسؤول متابعة العميل: {shipment.client_follow_up_user?.name ?? '—'}
        </p>
      </div>

      <Can permission="shipment-assignments.store">
        {showAssignForm ? (
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <ShipmentAssignForm shipment={shipment} />
          </div>
        ) : null}
      </Can>

      <Can permission="shipment-assignments.index">
        <div className="border-t border-slate-100 pt-4">
          <h3 className="mb-2 text-sm font-medium text-slate-700">سجل التعيين</h3>
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          ) : !history?.length ? (
            <p className="text-sm text-slate-500">لا يوجد سجل</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {history.map((log) => (
                <li key={log.id} className="rounded-md border border-slate-100 p-3">
                  <p>
                    {log.from_user?.name ?? '—'} → {log.to_user?.name ?? '—'}
                  </p>
                  <p className="text-slate-500">
                    {log.stage ? (STAGE_LABELS[log.stage as ShipmentStage] ?? log.stage) : '—'} ·{' '}
                    {ASSIGNMENT_TYPE_LABELS[log.assignment_type]} ·{' '}
                    {log.started_at ? new Date(log.started_at).toLocaleString('ar-SA') : '—'}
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
