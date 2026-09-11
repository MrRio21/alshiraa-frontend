import {
  CARGO_FORM_LABELS,
  HOUSE_BL_LABEL,
  OPERATION_TYPE_LABELS,
  SHIPMENT_MODE_LABELS,
  formatQty,
  showsHouseBl,
} from '../../utils/shipmentLabels'
import { entityName } from '../../utils/shipmentDetailPresentation'
import {
  expectedArrivalDate,
  isCoreFieldsLocked,
} from '../../utils/shipmentWorkflow'
import type {
  CargoForm,
  OperationType,
  Shipment,
  ShipmentMode,
} from '../../types/shipment.type'
import { DetailField, DetailFieldGrid, DetailNotice, DetailPanel } from './DetailLayout'

interface ShipmentMasterDataTabProps {
  shipment: Shipment
}

export function ShipmentMasterDataTab({ shipment }: ShipmentMasterDataTabProps) {
  const locked = isCoreFieldsLocked(shipment)
  const arrival = expectedArrivalDate(shipment)

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <DetailPanel title="بيانات التشغيل">
        <DetailFieldGrid cols={2}>
          <DetailField label="رقم المعاملة" value={shipment.transaction_number} mono />
          <DetailField
            label="نوع المعاملة"
            value={
              OPERATION_TYPE_LABELS[shipment.operation_type as OperationType] ??
              shipment.operation_type
            }
          />
          <DetailField
            label="وسيلة الشحن"
            value={
              SHIPMENT_MODE_LABELS[shipment.shipment_mode as ShipmentMode] ??
              shipment.shipment_mode
            }
          />
          <DetailField
            label="شكل الحمولة"
            value={CARGO_FORM_LABELS[shipment.cargo_form as CargoForm] ?? shipment.cargo_form}
          />
          <DetailField
            label="تاريخ المعاملة"
            value={shipment.transaction_date || '—'}
            className="sm:col-span-2"
          />
        </DetailFieldGrid>
        {locked ? (
          <div className="mt-3">
            <DetailNotice>حقول التشغيل للقراءة فقط بعد مغادرة مرحلة العمليات.</DetailNotice>
          </div>
        ) : null}
      </DetailPanel>

      <DetailPanel title="الأطراف">
        <DetailFieldGrid cols={2}>
          <DetailField label="العميل" value={entityName(shipment.client, shipment.client_id)} />
          <DetailField
            label="العميل الفرعي"
            value={entityName(shipment.sub_client, shipment.sub_client_id)}
          />
          <DetailField label="المورد" value={entityName(shipment.supplier, shipment.supplier_id)} />
          <DetailField label="الوكيل" value={entityName(shipment.agent, shipment.agent_id)} />
          <DetailField
            label="وكيل الشحن"
            value={entityName(shipment.freight_forwarder, shipment.freight_forwarder_id)}
          />
          <DetailField
            label="شركة الشحن"
            value={entityName(shipment.shipping_line, shipment.shipping_line_id)}
          />
          <DetailField
            label="مسؤول خدمة العملاء (من العميل)"
            value={shipment.client_follow_up_user?.name ?? '—'}
            className="sm:col-span-2"
          />
        </DetailFieldGrid>
      </DetailPanel>

      <DetailPanel title="الموانئ وبيانات الشحن">
        <DetailFieldGrid cols={2}>
          <DetailField
            label="ميناء التحميل"
            value={entityName(shipment.port_of_loading, shipment.port_of_loading_id)}
          />
          <DetailField
            label="ميناء الوصول"
            value={entityName(shipment.port_of_entry, shipment.port_of_entry_id)}
          />
          <DetailField label="المحطة" value={entityName(shipment.terminal, shipment.terminal_id)} />
          <DetailField label="رقم البوليصة" value={shipment.bl_number?.trim() || '—'} mono />
          {showsHouseBl(shipment.cargo_form) ? (
            <DetailField
              label={HOUSE_BL_LABEL}
              value={shipment.secondary_bl_number?.trim() || '—'}
              mono
            />
          ) : null}
          <DetailField label="تاريخ الشحن" value={shipment.shipping_date || '—'} />
          <DetailField
            label="الوصول المتوقع"
            value={arrival ? new Date(arrival).toLocaleDateString('ar-SA') : '—'}
          />
          <DetailField label="انتهاء D/O" value={shipment.do_expiry_date || '—'} />
        </DetailFieldGrid>
      </DetailPanel>

      <DetailPanel title="الأوزان والكميات">
        <DetailFieldGrid cols={2}>
          <DetailField label="الوزن الإجمالي" value={formatQty(shipment.gross_weight)} />
          <DetailField label="الوزن الصافي" value={formatQty(shipment.net_weight)} />
          <DetailField label="الحجم" value={formatQty(shipment.volume_cbm)} />
          <DetailField label="عدد الحاويات" value={formatQty(shipment.containers_count)} />
          <DetailField label="عدد الطرود" value={formatQty(shipment.packages_count)} />
        </DetailFieldGrid>
      </DetailPanel>

      {shipment.notes ? (
        <DetailPanel title="ملاحظات" className="xl:col-span-2">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {shipment.notes}
          </p>
        </DetailPanel>
      ) : null}
    </div>
  )
}
