import { Loader2, UserCheck } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { hasRepresentativeQueuePrivilegedRole } from '../../utils/representativeQueue'
import { useShipmentAssignmentHistory } from '../../hooks/useClearanceWorkflow'
import { ASSIGNMENT_TYPE_LABELS } from '../../utils/clearanceWorkflowLabels'
import { getDetailStageLabel } from '../../utils/shipmentDetailPresentation'
import { formatShipmentDateTime } from '../../utils/shipmentTableConstants'
import { ShipmentAssignForm } from './ShipmentAssignForm'
import type { Shipment, ShipmentStage } from '../../types/shipment.type'
import { DetailPanel } from '../detail/DetailLayout'
import { t } from '@/i18n/t'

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

function personInitials(name?: string | null): string {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? []
  if (parts.length === 0) return '؟'
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
}

export function ShipmentAssignmentSection({
  shipment,
  enabled = true,
}: ShipmentAssignmentSectionProps) {
  const user = useAuthStore((state) => state.user)
  const isPrivileged = hasRepresentativeQueuePrivilegedRole(user)
  const showAssignForm = canShowShipmentAssignForm(shipment, isPrivileged)

  const { data: history, isLoading } = useShipmentAssignmentHistory(shipment.id, enabled)
  const assigneeName = shipment.current_assignee?.name ?? null
  const followUpName = shipment.client_follow_up_user?.name ?? null

  return (
    <DetailPanel
      compact
      title={t('التعيين الحالي')}
      action={
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
          <UserCheck className="h-3.5 w-3.5" />
        </span>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(11rem,14rem)_minmax(0,1fr)]">
          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2">
            <div
              className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                assigneeName
                  ? 'bg-navy-700 text-white'
                  : 'bg-white text-slate-400 ring-1 ring-slate-200'
              }`}
            >
              {personInitials(assigneeName)}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">{t('المسؤول الحالي')}</p>
              <p className="truncate text-sm font-bold text-slate-800">
                {assigneeName ?? t('لا يوجد مسؤول معيّن')}
              </p>
              <p className="text-[11px] text-slate-500">
                
                {t('متابعة العميل:')} {followUpName ?? '—'}
              </p>
            </div>
          </div>

          <Can permission="shipment-assignments.store">
            {showAssignForm ? <ShipmentAssignForm shipment={shipment} compact /> : null}
          </Can>
        </div>

        <Can permission="shipment-assignments.index">
          <div className="border-t border-slate-100 pt-2.5">
            <h3 className="mb-2 text-xs font-semibold text-slate-700">{t('سجل التعيين')}</h3>
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            ) : !history?.length ? (
              <p className="text-sm text-slate-500">{t('لا يوجد سجل')}</p>
            ) : (
              <ul className="max-h-40 space-y-1.5 overflow-y-auto">
                {history.map((log, index) => {
                  const toName = log.to_user?.name ?? '—'
                  const isCurrent = index === 0 && !log.ended_at
                  return (
                    <li
                      key={log.id}
                      className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 ${
                        isCurrent ? 'bg-navy-50/70' : 'bg-slate-50'
                      }`}
                    >
                      <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                        {personInitials(log.to_user?.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {log.from_user?.name ?? '—'}
                          <span className="mx-1 font-normal text-slate-400">←</span>
                          {toName}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {log.stage ? getDetailStageLabel(log.stage as ShipmentStage) : '—'}
                          {' · '}
                          {t(ASSIGNMENT_TYPE_LABELS[log.assignment_type])}
                          {' · '}
                          {formatShipmentDateTime(log.started_at)}
                        </p>
                      </div>
                      {isCurrent ? (
                        <span className="flex-shrink-0 rounded-full bg-navy-700 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          
                          {t('حالي')}
                        </span>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </Can>
      </div>
    </DetailPanel>
  )
}
