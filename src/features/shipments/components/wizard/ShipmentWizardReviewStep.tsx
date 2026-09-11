import type { ShipmentFormInput } from '../../schemas/shipment.schema'
import { formatBayanNumberDisplay } from '../detail/BayanDisplayCard'
import type { WizardDocumentSlot } from '../../utils/wizardDocuments'
import { getValidContainers } from '../../utils/containerSync'
import { usesContainers } from '../../utils/shipmentWorkflow'
import {
  CARGO_FORM_LABELS,
  CONTAINER_STATUS_LABELS,
  HOUSE_BL_LABEL,
  OPERATION_TYPE_LABELS,
  SHIPMENT_MODE_LABELS,
  formatQty,
  showsHouseBl,
} from '../../utils/shipmentLabels'

interface ReviewRow {
  label: string
  value: string
}

interface ShipmentWizardReviewStepProps {
  values: ShipmentFormInput
  bayanNumber?: string | null
  clientName?: string
  subClientName?: string
  customerServiceName?: string
  portOfLoadingName?: string
  portOfEntryName?: string
  terminalName?: string
  agentName?: string
  shippingLineName?: string
  freightForwarderName?: string
  supplierName?: string
  documents: WizardDocumentSlot[]
}

function Section({ title, rows }: { title: string; rows: ReviewRow[] }) {
  return (
    <div className="card bg-slate-50 border border-slate-200 p-4 space-y-2">
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm md:grid-cols-2 md:gap-y-1">
        {rows.map((row) => (
          <div key={row.label} className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-3 md:block">
            <dt className="shrink-0 text-slate-500">{row.label}</dt>
            <dd className="min-w-0 break-words font-medium text-slate-800">{row.value || '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function display(value: string | number | null | undefined): string {
  if (value == null || value === '') return '—'
  return String(value)
}

export function ShipmentWizardReviewStep({
  values,
  bayanNumber,
  clientName,
  subClientName,
  customerServiceName,
  portOfLoadingName,
  portOfEntryName,
  terminalName,
  agentName,
  shippingLineName,
  freightForwarderName,
  supplierName,
  documents,
}: ShipmentWizardReviewStepProps) {
  const containers = getValidContainers(values.containers)
  const containerApplicable =
    usesContainers(values.cargo_form) && values.shipment_mode !== 'air'
  const showContainers = containerApplicable && containers.length > 0

  return (
    <div className="space-y-4">
      <Section
        title="البيانات الأساسية"
        rows={[
          { label: 'رقم المعاملة', value: display(values.transaction_number) },
          { label: 'نوع المعاملة', value: OPERATION_TYPE_LABELS[values.operation_type] },
          { label: 'وسيلة الشحن', value: SHIPMENT_MODE_LABELS[values.shipment_mode] },
          { label: 'شكل الحمولة', value: CARGO_FORM_LABELS[values.cargo_form] },
          { label: 'تاريخ المعاملة', value: display(values.transaction_date) },
        ]}
      />
      <Section
        title="الموانئ"
        rows={[
          { label: 'ميناء التحميل', value: display(portOfLoadingName) },
          { label: 'ميناء الوصول', value: display(portOfEntryName) },
          { label: 'المحطة', value: display(terminalName) },
        ]}
      />
      <Section
        title="العميل والأطراف"
        rows={[
          { label: 'العميل', value: display(clientName ?? values.client_id) },
          { label: 'العميل الفرعي', value: display(subClientName) },
          { label: 'خدمة العملاء', value: display(customerServiceName) },
          { label: 'الوكيل الملاحي المحلي', value: display(agentName) },
          { label: 'شركة / خط الشحن', value: display(shippingLineName) },
          { label: 'وكيل الشحن', value: display(freightForwarderName) },
          ...(supplierName
            ? [{ label: 'المورد', value: display(supplierName) }]
            : []),
        ]}
      />
      <Section
        title="بيانات الشحن"
        rows={[
          { label: 'رقم البوليصة (B/L)', value: display(values.bl_number) },
          ...(showsHouseBl(values.cargo_form)
            ? [{ label: HOUSE_BL_LABEL, value: display(values.secondary_bl_number) }]
            : []),
          { label: 'رقم البيان', value: formatBayanNumberDisplay(bayanNumber) },
          { label: 'تاريخ الوصول المتوقع', value: display(values.expected_arrival_date) },
          { label: 'تاريخ الشحن', value: display(values.shipping_date) },
          { label: 'الوزن الإجمالي', value: formatQty(values.gross_weight) },
          { label: 'الوزن الصافي', value: formatQty(values.net_weight) },
          { label: 'الحجم (CBM)', value: formatQty(values.volume_cbm) },
          ...(containerApplicable
            ? [{ label: 'عدد الحاويات', value: display(values.containers_count) }]
            : []),
          { label: 'عدد الطرود', value: display(values.packages_count) },
        ]}
      />

      {showContainers && (
        <div className="card bg-slate-50 border border-slate-200 p-4 space-y-2">
          <h3 className="font-semibold text-slate-800">الحاويات ({containers.length})</h3>
          {containers.length === 0 ? (
            <p className="text-sm text-slate-500">لا توجد حاويات مدخلة</p>
          ) : (
            <ul className="text-sm space-y-1">
              {containers.map((container) => (
                <li key={container.container_number} className="break-all font-mono text-slate-700">
                  {container.container_number}
                  {container.container_size ? ` — ${container.container_size}` : ''}
                  {container.container_type ? ` / ${container.container_type}` : ''}
                  {container.current_status
                    ? ` — ${CONTAINER_STATUS_LABELS[container.current_status]}`
                    : ''}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="card bg-slate-50 border border-slate-200 p-4 space-y-2">
        <h3 className="font-semibold text-slate-800">المستندات — اختياري</h3>
        {documents.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد مستندات مرفقة</p>
        ) : (
          <ul className="text-sm space-y-1">
            {documents.map((doc) => (
              <li key={doc.localId} className="break-words text-slate-700">
                {doc.typeName}
                {doc.fileName ? ` — ${doc.fileName}` : ''}
                {doc.status === 'uploaded' ? ' (مرفوع)' : ''}
                {doc.status === 'failed' ? ' (فشل الرفع)' : ''}
                {doc.status === 'pending' ? ' (بانتظار الرفع)' : ''}
                {doc.replacesUploadedId ? ' (استبدال بعد نجاح الرفع)' : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
