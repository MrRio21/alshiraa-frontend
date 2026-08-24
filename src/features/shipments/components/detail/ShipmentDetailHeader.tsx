import { Link } from 'react-router-dom'
import { ChevronLeft, ClipboardList, Pencil } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { ColoredBadge } from '../ColoredBadge'
import {
  formatShipmentNumber,
  LIFECYCLE_LABELS,
  STAGE_COLORS,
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
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/shipments" className="hover:text-navy-700">
            الشحنات
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>تفاصيل الشحنة</span>
        </div>

        <h1 className="text-xl font-bold text-slate-800 font-mono">
          {formatShipmentNumber(shipment)}
        </h1>

        <div className="flex flex-wrap items-center gap-2 mt-2">
          <ColoredBadge
            bg={stageColors.bg}
            text={stageColors.text}
            label={getDetailStageLabel(stage)}
          />
          <span className="text-xs text-slate-400">
            دورة الحياة:{' '}
            {LIFECYCLE_LABELS[shipment.lifecycle_status as ShipmentLifecycleStatus] ??
              shipment.lifecycle_status}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-sm">
          <p>
            <span className="text-slate-500">العميل: </span>
            <span className="font-medium text-slate-800">
              {entityName(shipment.client, shipment.client_id)}
            </span>
          </p>
          {shipment.sub_client_id ? (
            <p>
              <span className="text-slate-500">العميل الفرعي: </span>
              <span className="font-medium text-slate-800">
                {entityName(shipment.sub_client, shipment.sub_client_id)}
              </span>
            </p>
          ) : null}
          <p>
            <span className="text-slate-500">رقم البوليصة: </span>
            <span className="font-mono font-medium text-slate-800">
              {shipment.bl_number?.trim() || '—'}
            </span>
          </p>
          <p>
            <span className="text-slate-500">القسم المسؤول: </span>
            <span className="font-medium text-slate-800">
              {getResponsibleDepartmentLabel(stage)}
            </span>
          </p>
          <p>
            <span className="text-slate-500">المسؤول الحالي: </span>
            <span className="font-medium text-slate-800">
              {shipment.current_assignee?.name ?? 'لا يوجد مسؤول معيّن'}
            </span>
          </p>
          <p>
            <span className="text-slate-500">الإجراء التالي: </span>
            <span className="font-medium text-slate-800">{getNextActionSummary(shipment)}</span>
          </p>
        </div>
        <div className="mt-3">
          <PaymentResponsibilityBadge shipment={shipment} />
        </div>
      </div>

      <div className="flex flex-shrink-0 items-center gap-2">
        <Link to="/shipments" className="btn-secondary btn-sm">
          العودة إلى الشحنات
        </Link>
        <Can permission="daily-updates.index">
          <Link to="/daily-updates" className="btn-secondary btn-sm">
            <ClipboardList className="w-4 h-4" />
            فتح التحديث اليومي
          </Link>
        </Can>
        {showOperationEdit ? (
          <Can permission="shipments.update">
            <Button type="button" variant="outline" onClick={onEdit}>
              <Pencil className="w-4 h-4 ml-1" />
              تعديل بيانات الشحنة
            </Button>
          </Can>
        ) : showReceptionCorrection ? (
          <Can allOf={['shipments.update', 'shipments.override-operation-lock']}>
            <Button type="button" variant="outline" onClick={onEdit}>
              <Pencil className="w-4 h-4 ml-1" />
              تصحيح بيانات الاستقبال
            </Button>
          </Can>
        ) : null}
      </div>
    </div>
  )
}
