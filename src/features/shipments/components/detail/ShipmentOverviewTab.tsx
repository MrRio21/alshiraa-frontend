import { ApplyContractPriceCard } from '../ApplyContractPriceCard'
import { isCoreFieldsLocked } from '../../utils/shipmentWorkflow'
import { hasRepresentativeQueuePrivilegedRole } from '../../utils/representativeQueue'
import { canViewContractPriceSection } from '../../utils/contractPriceAccess'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import type { Shipment, ShipmentStage } from '../../types/shipment.type'
import {
  HOUSE_BL_LABEL,
  showsHouseBl,
} from '../../utils/shipmentLabels'
import {
  entityName,
  getResponsibleDepartmentLabel,
} from '../../utils/shipmentDetailPresentation'
import {
  DetailField,
  DetailFieldGrid,
  DetailNotice,
  DetailPanel,
} from './DetailLayout'
import { ShipmentNextActionCard } from './ShipmentNextActionCard'
import { ShipmentWorkflowStrip } from './ShipmentWorkflowStrip'
import { ShipmentAssignForm } from '../workflow/ShipmentAssignForm'
import {
  getAssignedRepresentativeDisplay,
  getRepresentativeAssignmentStateLabel,
  isRepresentativeCoverageMismatchState,
  REPRESENTATIVE_COVERAGE_MISMATCH_REVIEW_NOTE,
  resolveRepresentativeAssignmentState,
} from '../../utils/representativeAssignment'
import { t } from '@/i18n/t'


interface ShipmentOverviewTabProps {
  shipment: Shipment
  enabled?: boolean
}

/** Compact command view — full field sets live in بيانات / تخليص tabs. */
export function ShipmentOverviewTab({ shipment, enabled = true }: ShipmentOverviewTabProps) {
  const locked = isCoreFieldsLocked(shipment)
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const showContractPrice = canViewContractPriceSection(user, hasPermission)
  const showPrivilegedAssign =
    hasRepresentativeQueuePrivilegedRole(user) &&
    (shipment.current_stage === 'operation' || shipment.current_stage === 'entry')
  const representativeState = resolveRepresentativeAssignmentState(shipment)
  const representativeStateLabel = getRepresentativeAssignmentStateLabel(representativeState)

  return (
    <div className="space-y-4">
      <ShipmentWorkflowStrip shipment={shipment} />
      <ShipmentNextActionCard shipment={shipment} enabled={enabled} />

      <DetailPanel title={t('المسؤولية التشغيلية')} description={t('القسم والمسؤولون الحاليون')}>
        <DetailFieldGrid cols={3}>
          <DetailField
            label={t('القسم المسؤول')}
            value={getResponsibleDepartmentLabel(shipment.current_stage as ShipmentStage)}
          />
          <DetailField
            label={t('المسؤول الحالي')}
            value={shipment.current_assignee?.name ?? t('لا يوجد مسؤول معيّن')}
          />
          <DetailField
            label={t('مسؤول خدمة العملاء (من العميل)')}
            value={shipment.client_follow_up_user?.name ?? '—'}
          />
          <DetailField label={t('المندوب المسند')} value={getAssignedRepresentativeDisplay(shipment)} />
          {representativeStateLabel ? (
            <DetailField label={t('حالة إسناد المندوب')} value={representativeStateLabel} />
          ) : null}
        </DetailFieldGrid>
        {isRepresentativeCoverageMismatchState(representativeState) ? (
          <div className="mt-3">
            <DetailNotice>{t(REPRESENTATIVE_COVERAGE_MISMATCH_REVIEW_NOTE)}</DetailNotice>
          </div>
        ) : null}
        {locked ? (
          <div className="mt-3">
            <DetailNotice>
              
              {t('بيانات التشغيل الأساسية والحاويات للقراءة فقط بعد مغادرة مرحلة العمليات.')}
            </DetailNotice>
          </div>
        ) : null}
        <Can permission="shipment-assignments.store">
          {showPrivilegedAssign ? (
            <div className="mt-4 border-t border-slate-100 pt-4">
              <ShipmentAssignForm shipment={shipment} />
            </div>
          ) : null}
        </Can>
      </DetailPanel>

      <DetailPanel title={t('مرجع سريع')}>
        <DetailFieldGrid cols={4}>
          <DetailField label={t('رقم المعاملة')} value={shipment.transaction_number} mono />
          <DetailField label={t('البوليصة')} value={shipment.bl_number?.trim() || '—'} mono />
          {showsHouseBl(shipment.cargo_form) ? (
            <DetailField
              label={HOUSE_BL_LABEL}
              value={shipment.secondary_bl_number?.trim() || '—'}
              mono
            />
          ) : null}
          <DetailField label={t('العميل')} value={entityName(shipment.client, shipment.client_id)} />
          <DetailField
            label={t('العقد')}
            value={
              shipment.contract?.contract_number ??
              (shipment.client_contract_id ? `#${shipment.client_contract_id}` : '—')
            }
          />
        </DetailFieldGrid>
      </DetailPanel>

      {showContractPrice ? <ApplyContractPriceCard shipment={shipment} /> : null}
    </div>
  )
}
