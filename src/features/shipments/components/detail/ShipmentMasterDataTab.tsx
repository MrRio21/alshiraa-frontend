import {
  CARGO_FORM_LABELS,
  OPERATION_TYPE_LABELS,
  SHIPMENT_MODE_LABELS,
  formatQty,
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
import { DetailRow } from './DetailRow'

interface ShipmentMasterDataTabProps {
  shipment: Shipment
}

export function ShipmentMasterDataTab({ shipment }: ShipmentMasterDataTabProps) {
  const locked = isCoreFieldsLocked(shipment)
  const arrival = expectedArrivalDate(shipment)

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-4">بيانات التشغيل</h2>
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
        <DetailRow label="تاريخ المعاملة" value={shipment.transaction_date || '—'} />
        {locked && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-md p-2">
            حقول التشغيل للقراءة فقط بعد مغادرة مرحلة العمليات.
          </p>
        )}
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-4">الأطراف</h2>
        <DetailRow label="العميل" value={entityName(shipment.client, shipment.client_id)} />
        <DetailRow
          label="العميل الفرعي"
          value={entityName(shipment.sub_client, shipment.sub_client_id)}
        />
        <DetailRow label="المورد" value={entityName(shipment.supplier, shipment.supplier_id)} />
        <DetailRow label="الوكيل" value={entityName(shipment.agent, shipment.agent_id)} />
        <DetailRow
          label="وكيل الشحن"
          value={entityName(shipment.freight_forwarder, shipment.freight_forwarder_id)}
        />
        <DetailRow
          label="شركة الشحن"
          value={entityName(shipment.shipping_line, shipment.shipping_line_id)}
        />
        <DetailRow
          label="مسؤول خدمة العملاء (من العميل)"
          value={shipment.client_follow_up_user?.name ?? '—'}
        />
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-4">الموانئ وبيانات الشحن</h2>
        <DetailRow
          label="ميناء التحميل"
          value={entityName(shipment.port_of_loading, shipment.port_of_loading_id)}
        />
        <DetailRow
          label="ميناء الوصول"
          value={entityName(shipment.port_of_entry, shipment.port_of_entry_id)}
        />
        <DetailRow label="المحطة" value={entityName(shipment.terminal, shipment.terminal_id)} />
        <DetailRow label="رقم البوليصة" value={shipment.bl_number?.trim() || '—'} />
        <DetailRow label="تاريخ الشحن" value={shipment.shipping_date || '—'} />
        <DetailRow
          label="الوصول المتوقع"
          value={arrival ? new Date(arrival).toLocaleDateString('ar-SA') : '—'}
        />
        <DetailRow label="انتهاء D/O" value={shipment.do_expiry_date || '—'} />
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-4">الأوزان والكميات</h2>
        <DetailRow label="الوزن الإجمالي" value={formatQty(shipment.gross_weight)} />
        <DetailRow label="الوزن الصافي" value={formatQty(shipment.net_weight)} />
        <DetailRow label="الحجم" value={formatQty(shipment.volume_cbm)} />
        <DetailRow label="عدد الحاويات" value={formatQty(shipment.containers_count)} />
        <DetailRow label="عدد الطرود" value={formatQty(shipment.packages_count)} />
      </div>

      {shipment.notes && (
        <div className="card p-6 space-y-3 md:col-span-2">
          <h2 className="font-semibold text-slate-800 mb-4">ملاحظات</h2>
          <p className="text-sm text-slate-700 whitespace-pre-wrap">{shipment.notes}</p>
        </div>
      )}
    </div>
  )
}
