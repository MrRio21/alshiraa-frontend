import { ApplyContractPriceCard } from '../ApplyContractPriceCard'
import {
  CARGO_FORM_LABELS,
  OPERATION_TYPE_LABELS,
  SHIPMENT_MODE_LABELS,
  formatQty,
} from '../../utils/shipmentLabels'
import {
  entityName,
  getResponsibleDepartmentLabel,
} from '../../utils/shipmentDetailPresentation'
import { isCoreFieldsLocked } from '../../utils/shipmentWorkflow'
import { hasRepresentativeQueuePrivilegedRole } from '../../utils/representativeQueue'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import type {
  CargoForm,
  OperationType,
  Shipment,
  ShipmentMode,
  ShipmentStage,
} from '../../types/shipment.type'
import { BayanDisplayCard } from './BayanDisplayCard'
import { DetailRow } from './DetailRow'
import { ShipmentNextActionCard } from './ShipmentNextActionCard'
import { ShipmentWorkflowStrip } from './ShipmentWorkflowStrip'
import { ShipmentAssignForm } from '../workflow/ShipmentAssignForm'

interface ShipmentOverviewTabProps {
  shipment: Shipment
  enabled?: boolean
}

export function ShipmentOverviewTab({ shipment, enabled = true }: ShipmentOverviewTabProps) {
  const locked = isCoreFieldsLocked(shipment)
  const user = useAuthStore((state) => state.user)
  const showPrivilegedAssign =
    hasRepresentativeQueuePrivilegedRole(user) &&
    (shipment.current_stage === 'operation' || shipment.current_stage === 'entry')

  return (
    <div className="space-y-5">
      <ShipmentWorkflowStrip shipment={shipment} />
      <ShipmentNextActionCard shipment={shipment} enabled={enabled} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="card p-6 space-y-3">
          <h2 className="font-semibold text-slate-800 mb-4">ملخص الشحنة</h2>
          <DetailRow label="رقم المعاملة" value={shipment.transaction_number} />
          <DetailRow
            label="نوع المعاملة"
            value={
              OPERATION_TYPE_LABELS[shipment.operation_type as OperationType] ??
              shipment.operation_type
            }
          />
          <DetailRow
            label="وسيلة الشحن"
            value={
              SHIPMENT_MODE_LABELS[shipment.shipment_mode as ShipmentMode] ??
              shipment.shipment_mode
            }
          />
          <DetailRow
            label="شكل الحمولة"
            value={CARGO_FORM_LABELS[shipment.cargo_form as CargoForm] ?? shipment.cargo_form}
          />
          <DetailRow label="رقم البوليصة" value={shipment.bl_number?.trim() || '—'} />
          <DetailRow
            label="العميل"
            value={entityName(shipment.client, shipment.client_id)}
          />
          {shipment.sub_client_id ? (
            <DetailRow
              label="العميل الفرعي"
              value={entityName(shipment.sub_client, shipment.sub_client_id)}
            />
          ) : null}
        </div>

        <div className="card p-6 space-y-3">
          <h2 className="font-semibold text-slate-800 mb-4">المسؤولية التشغيلية</h2>
          <DetailRow
            label="القسم المسؤول"
            value={getResponsibleDepartmentLabel(shipment.current_stage as ShipmentStage)}
          />
          <DetailRow
            label="المسؤول الحالي"
            value={shipment.current_assignee?.name ?? 'لا يوجد مسؤول معيّن'}
          />
          <DetailRow
            label="مسؤول خدمة العملاء (من العميل)"
            value={shipment.client_follow_up_user?.name ?? '—'}
          />
          {locked && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-md p-2">
              بيانات التشغيل الأساسية والحاويات للقراءة فقط بعد مغادرة مرحلة العمليات.
            </p>
          )}
          <Can permission="shipment-assignments.store">
            {showPrivilegedAssign ? (
              <div className="border-t border-slate-100 pt-4">
                <ShipmentAssignForm shipment={shipment} />
              </div>
            ) : null}
          </Can>
        </div>

        <BayanDisplayCard
          shipment={shipment}
          hideStatus={shipment.current_stage === 'entry'}
          numberOnly={shipment.current_stage !== 'entry'}
        />

        <div className="card p-6 space-y-3">
          <h2 className="font-semibold text-slate-800 mb-4">لقطة تشغيلية</h2>
          <DetailRow
            label="ميناء الوصول"
            value={entityName(shipment.port_of_entry, shipment.port_of_entry_id)}
          />
          <DetailRow label="عدد الحاويات" value={formatQty(shipment.containers_count)} />
          <DetailRow label="عدد الطرود" value={formatQty(shipment.packages_count)} />
          <DetailRow
            label="العقد"
            value={shipment.contract?.contract_number ?? (shipment.client_contract_id ? `#${shipment.client_contract_id}` : '—')}
          />
        </div>
      </div>

      <ApplyContractPriceCard shipment={shipment} />
    </div>
  )
}
