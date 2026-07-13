import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Pencil } from 'lucide-react'
import { useShipment } from '../hooks/useShipments'
import { ShipmentStatusBadge } from './ShipmentStatusBadge'
import { ColoredBadge } from './ColoredBadge'
import {
  SHIPMENT_TYPE_COLORS,
  SHIPMENT_WORKFLOW_STATUS_COLORS,
} from '../utils/shipmentTableConstants'
import { resolveWorkflowStatus } from '../utils/shipmentFormUtils'
import { ShipmentContainersTab } from './ShipmentContainersTab'
import { ShipmentStatusLogsTab } from './ShipmentStatusLogsTab'
import { ShipmentAttachmentsTab } from './ShipmentAttachmentsTab'
import { Button } from '@/components/ui/button'

const TABS = [
  { id: 'details', label: 'تفاصيل الشحنة' },
  { id: 'containers', label: 'الحاويات' },
  { id: 'status-logs', label: 'سجل الحالات' },
  { id: 'attachments', label: 'المرفقات' },
] as const

type TabId = (typeof TABS)[number]['id']

const TRANSACTION_TYPE_LABELS: Record<number, string> = {
  0: 'استيراد',
  1: 'تصدير',
  2: 'عبور',
}

const CARGO_TYPE_LABELS: Record<number, string> = {
  0: 'عامة',
  1: 'مبردة',
  2: 'خطرة',
  3: 'FCL',
  4: 'LCL',
}

const CUSTOMS_PAYMENT_LABELS: Record<number, string> = {
  0: 'غير مدفوع',
  1: 'جزئي',
  2: 'مدفوع',
}

const PAYMENT_RESPONSIBILITY_LABELS: Record<number, string> = {
  0: 'الوكالة',
  1: 'العميل',
}

function WorkflowBadge({ status }: { status: number | null | undefined }) {
  if (status == null) return <>—</>
  const cfg = SHIPMENT_WORKFLOW_STATUS_COLORS[status]
  if (!cfg) return <>—</>
  return <ColoredBadge {...cfg} />
}

function ShipmentTypeBadge({ type }: { type: number | null | undefined }) {
  if (type == null) return <>—</>
  const cfg = SHIPMENT_TYPE_COLORS[type]
  if (!cfg) return <>—</>
  return <ColoredBadge {...cfg} />
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left">{value ?? '—'}</span>
    </div>
  )
}

function formatDate(date: string | null | undefined) {
  return date ? new Date(date).toLocaleDateString('ar-SA') : '—'
}

export function ShipmentDetailPage() {
  const { id } = useParams()
  const shipmentId = id ? parseInt(id, 10) : 0
  const [activeTab, setActiveTab] = useState<TabId>('details')

  const { data: shipment, isLoading } = useShipment(shipmentId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!shipment) {
    return <div className="p-8 text-center text-slate-500">الشحنة غير موجودة</div>
  }

  const displayNumber =
    shipment.shipment_number ?? shipment.transaction_number ?? `#${shipment.id}`

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/shipments" className="hover:text-navy-700 transition-colors">
              الشحنات
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>تفاصيل الشحنة</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-slate-800">{displayNumber}</h1>
            {shipment.current_status && (
              <ShipmentStatusBadge
                label={shipment.current_status.name_ar}
                color={shipment.current_status.color}
              />
            )}
          </div>
          {shipment.client && (
            <p className="text-slate-500 text-sm mt-0.5">{shipment.client.name_ar}</p>
          )}
        </div>
        <Link to={`/shipments/${shipmentId}/edit`}>
          <Button>
            <Pencil className="h-4 w-4 ml-2" />
            تعديل
          </Button>
        </Link>
      </div>

      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-navy-700 text-navy-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'details' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="card p-6 space-y-3">
            <h2 className="font-semibold text-slate-800 mb-4">المعلومات الأساسية</h2>
            <DetailRow label="رقم المعاملة:" value={shipment.transaction_number} />
            <DetailRow
              label="نوع المعاملة:"
              value={TRANSACTION_TYPE_LABELS[shipment.transaction_type]}
            />
            <DetailRow
              label="نوع الشحنة:"
              value={<ShipmentTypeBadge type={shipment.shipment_type} />}
            />
            <DetailRow
              label="حالة سير العمل:"
              value={<WorkflowBadge status={resolveWorkflowStatus(shipment)} />}
            />
            <DetailRow
              label="نوع البضاعة:"
              value={CARGO_TYPE_LABELS[shipment.cargo_type]}
            />
            <DetailRow label="تاريخ المعاملة:" value={formatDate(shipment.transaction_date)} />
            <DetailRow label="رقم البوليصة:" value={shipment.bl_number} />
            <DetailRow label="رقم البيان:" value={shipment.bayan_number} />
            <DetailRow
              label="تاريخ البيان (ميلادي):"
              value={formatDate(shipment.bayan_date_gregorian)}
            />
            <DetailRow label="تاريخ البيان (هجري):" value={shipment.bayan_date_hijri} />
          </div>

          <div className="card p-6 space-y-3">
            <h2 className="font-semibold text-slate-800 mb-4">الموانئ والمحطة</h2>
            <DetailRow
              label="ميناء التحميل:"
              value={shipment.port_of_loading?.name_ar}
            />
            <DetailRow
              label="ميناء الوصول:"
              value={
                shipment.port_of_entry?.name_ar ?? shipment.port_of_discharge?.name_ar
              }
            />
            <DetailRow label="المحطة:" value={shipment.terminal?.name_ar} />
            <DetailRow
              label="تاريخ الشحن:"
              value={formatDate(shipment.shipping_date)}
            />
            <DetailRow
              label="الوصول المتوقع:"
              value={formatDate(
                shipment.expected_arrival_date ?? shipment.estimated_arrival
              )}
            />
            <DetailRow label="انتهاء D/O:" value={formatDate(shipment.do_expiry_date)} />
          </div>

          <div className="card p-6 space-y-3">
            <h2 className="font-semibold text-slate-800 mb-4">الأطراف المعنية</h2>
            <DetailRow label="العميل:" value={shipment.client?.name_ar} />
            <DetailRow
              label="العميل الفرعي:"
              value={shipment.sub_client?.name_ar ?? '—'}
            />
            <DetailRow label="المورد:" value={shipment.supplier?.name_ar} />
            <DetailRow label="الوكيل:" value={shipment.agent?.name_ar} />
            <DetailRow
              label="وكيل الشحن:"
              value={shipment.freight_forwarder?.name_ar}
            />
            <DetailRow
              label="شركة الشحن:"
              value={shipment.shipping_line?.name_ar}
            />
            <DetailRow
              label="مسؤول المتابعة:"
              value={shipment.assigned_user?.name}
            />
          </div>

          <div className="card p-6 space-y-3">
            <h2 className="font-semibold text-slate-800 mb-4">الحالات والمالية</h2>
            <DetailRow label="حالة الشحنة:" value={shipment.current_status?.name_ar} />
            <DetailRow
              label="حالة التخليص:"
              value={shipment.clearance_status?.name_ar}
            />
            <DetailRow label="حالة الناقلة:" value={shipment.vessel_status?.name_ar} />
            <DetailRow
              label="حالة الدفع الجمركي:"
              value={CUSTOMS_PAYMENT_LABELS[shipment.customs_payment_status]}
            />
            {shipment.payment_responsibility != null && (
              <DetailRow
                label="مسؤولية الدفع (من العميل):"
                value={PAYMENT_RESPONSIBILITY_LABELS[shipment.payment_responsibility]}
              />
            )}
            <DetailRow label="أيام السماح:" value={shipment.free_days} />
          </div>

          <div className="card p-6 space-y-3">
            <h2 className="font-semibold text-slate-800 mb-4">الأوزان والكميات</h2>
            <DetailRow label="الوزن الإجمالي (kg):" value={shipment.gross_weight} />
            <DetailRow label="الحجم (CBM):" value={shipment.volume_cbm} />
            <DetailRow label="عدد الحاويات:" value={shipment.containers_count} />
            <DetailRow label="عدد الطرود:" value={shipment.package_count} />
          </div>

          {shipment.notes && (
            <div className="card p-6 md:col-span-2">
              <h2 className="font-semibold text-slate-800 mb-3">ملاحظات</h2>
              <p className="text-sm text-slate-700 leading-relaxed">{shipment.notes}</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'containers' && <ShipmentContainersTab shipmentId={shipmentId} />}
      {activeTab === 'status-logs' && <ShipmentStatusLogsTab shipmentId={shipmentId} />}
      {activeTab === 'attachments' && <ShipmentAttachmentsTab shipmentId={shipmentId} />}
    </div>
  )
}
