import { Link } from 'react-router-dom'
import { ChevronLeft, ClipboardList, Pencil } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { ColoredBadge } from '../ColoredBadge'
import {
  formatShipmentNumber,
  HOUSE_BL_LABEL,
  LIFECYCLE_LABELS,
  STAGE_COLORS,
  showsHouseBl,
} from '../../utils/shipmentLabels'
import {
  entityName,
  getDetailStageLabel,
  getNextActionSummary,
  getResponsibleDepartmentLabel,
} from '../../utils/shipmentDetailPresentation'
import {
  canCorrectReception,
  canEditOperationShipment,
} from '../../utils/shipmentWorkflow'
import { PaymentResponsibilityBadge } from '../shared/PaymentResponsibilityBadge'
import { useAuthStore } from '@/store/authStore'
import type { Shipment, ShipmentLifecycleStatus, ShipmentStage } from '../../types/shipment.type'
import { isTransportNotRequired, TRANSPORT_NOT_REQUIRED_LABEL_AR } from '../../utils/shipmentTransportRequirement'
import {
  getAssignedRepresentativeDisplay,
  getRepresentativeAssignmentStateLabel,
  isRepresentativeCoverageMismatchState,
  resolveRepresentativeAssignmentState,
} from '../../utils/representativeAssignment'
import { DetailMetaChip } from './DetailLayout'
import { t } from '@/i18n/t'


interface ShipmentDetailHeaderProps {
  shipment: Shipment
  onEdit: () => void
}

export function ShipmentDetailHeader({ shipment, onEdit }: ShipmentDetailHeaderProps) {
  const user = useAuthStore((state) => state.user)
  const hasUpdate = useAuthStore((state) => state.hasPermission('shipments.update'))
  const hasOverride = useAuthStore((state) =>
    state.hasPermission('shipments.override-operation-lock')
  )
  const showOperationEdit = canEditOperationShipment(shipment, hasUpdate, user)
  const showReceptionCorrection = canCorrectReception(shipment, hasUpdate, hasOverride)
  const stage = shipment.current_stage as ShipmentStage
  const stageColors = STAGE_COLORS[stage] ?? { bg: 'bg-slate-100', text: 'text-slate-800' }

  return (
    <header className="overflow-hidden rounded-2xl border border-navy-800/15 bg-[#1a3460] shadow-[var(--shadow-sm)]">
      <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-blue-100/75">
            <Link to="/shipments" className="hover:text-white">
              
              {t('الشحنات')}
            </Link>
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="text-blue-50/90">{t('تفاصيل الشحنة')}</span>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="break-all font-mono text-2xl font-bold tracking-tight text-white">
              {formatShipmentNumber(shipment)}
            </h1>
            <ColoredBadge
              bg={stageColors.bg}
              text={stageColors.text}
              label={getDetailStageLabel(stage)}
            />
            <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-xs text-blue-50/90">
              
              {t('دورة الحياة:')}{' '}
              {t(
                LIFECYCLE_LABELS[shipment.lifecycle_status as ShipmentLifecycleStatus] ??
                  shipment.lifecycle_status
              )}
            </span>
            {isTransportNotRequired(shipment) ? (
              <span className="rounded-full border border-sky-200/40 bg-sky-400/20 px-2.5 py-0.5 text-xs text-sky-50">
                {t(TRANSPORT_NOT_REQUIRED_LABEL_AR)}
              </span>
            ) : null}
          </div>

          <div className="pt-1">
            <PaymentResponsibilityBadge shipment={shipment} />
          </div>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            to="/shipments"
            className="inline-flex items-center rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-50 hover:bg-white/15 hover:text-white"
          >
            
            {t('العودة إلى الشحنات')}
          </Link>
          <Can permission="daily-updates.index">
            <Link
              to="/daily-updates"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-50 hover:bg-white/15 hover:text-white"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              
              {t('فتح التحديث اليومي')}
            </Link>
          </Can>
          {showOperationEdit ? (
            <Can permission="shipments.update">
              <Button
                type="button"
                onClick={onEdit}
                className="h-8 rounded-xl bg-white px-3 text-xs font-medium text-[#1a3460] hover:bg-blue-50"
              >
                <Pencil className="ml-1 h-3.5 w-3.5" />
                
                {t('تعديل بيانات الشحنة')}
              </Button>
            </Can>
          ) : showReceptionCorrection ? (
            <Can allOf={['shipments.update', 'shipments.override-operation-lock']}>
              <Button
                type="button"
                onClick={onEdit}
                className="h-8 rounded-xl bg-white px-3 text-xs font-medium text-[#1a3460] hover:bg-blue-50"
              >
                <Pencil className="ml-1 h-3.5 w-3.5" />
                
                {t('تصحيح بيانات الاستقبال')}
              </Button>
            </Can>
          ) : null}
        </div>
      </div>

      <div className="border-t border-white/10 bg-[#254876] px-5 py-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          <DetailMetaChip
            label={t('العميل')}
            value={entityName(shipment.client, shipment.client_id)}
          />
          {shipment.sub_client_id ? (
            <DetailMetaChip
              label={t('العميل الفرعي')}
              value={entityName(shipment.sub_client, shipment.sub_client_id)}
            />
          ) : (
            <DetailMetaChip label={t('العميل الفرعي')} value="—" />
          )}
          <DetailMetaChip
            label={t('رقم البوليصة')}
            value={shipment.bl_number?.trim() || '—'}
            mono
          />
          {showsHouseBl(shipment.cargo_form) ? (
            <DetailMetaChip
              label={HOUSE_BL_LABEL}
              value={shipment.secondary_bl_number?.trim() || '—'}
              mono
            />
          ) : null}
          <DetailMetaChip
            label={t('القسم المسؤول')}
            value={getResponsibleDepartmentLabel(stage)}
          />
          <DetailMetaChip
            label={t('المسؤول الحالي')}
            value={shipment.current_assignee?.name ?? t('لا يوجد مسؤول معيّن')}
          />
          <DetailMetaChip
            label={t('المندوب المسند')}
            value={assignedRepresentativeChipValue(shipment)}
          />
          <DetailMetaChip label={t('الإجراء التالي')} value={getNextActionSummary(shipment)} />
        </div>
      </div>
    </header>
  )
}

function assignedRepresentativeChipValue(shipment: Shipment) {
  const state = resolveRepresentativeAssignmentState(shipment)
  const stateLabel = getRepresentativeAssignmentStateLabel(state)
  const name = getAssignedRepresentativeDisplay(shipment)
  if (isRepresentativeCoverageMismatchState(state)) {
    return `${name} — ${stateLabel ?? ''}`.trim()
  }
  if (stateLabel && stateLabel !== name) {
    return `${name} · ${stateLabel}`
  }
  return name
}
