import type { LucideIcon } from 'lucide-react'
import {
  Package,
  ArrowDown,
  ArrowUp,
  ArrowRightLeft,
  AlertCircle,
  Container,
  Anchor,
  MapPin,
  Plane,
  FileEdit,
  CheckCircle,
  Truck,
  Flag,
  Lock,
  XCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Shipment } from '../types/shipment.type'
import {
  TransactionType,
  CustomsPaymentStatus,
  ShipmentType,
  ShipmentWorkflowStatus,
} from '../types/shipment.type'

interface StatCardProps {
  title: string
  value: number | string
  icon: LucideIcon
  color: string
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <div
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-lg text-white flex-shrink-0',
          color
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs text-slate-500">{title}</p>
        <p className="text-lg font-bold text-slate-800">{value}</p>
      </div>
    </div>
  )
}

interface ShipmentStatsCardsProps {
  shipments: Shipment[]
  totalCount: number
}

export function ShipmentStatsCards({ shipments, totalCount }: ShipmentStatsCardsProps) {
  const importCount = shipments.filter((s) => s.transaction_type === TransactionType.Import).length
  const exportCount = shipments.filter((s) => s.transaction_type === TransactionType.Export).length
  const transitCount = shipments.filter((s) => s.transaction_type === TransactionType.Transit).length
  const unpaidCount = shipments.filter(
    (s) => s.customs_payment_status === CustomsPaymentStatus.Unpaid
  ).length
  const totalContainers = shipments.reduce((sum, s) => sum + (s.containers_count ?? 0), 0)

  const seaPortCount = shipments.filter((s) => s.shipment_type === ShipmentType.SeaPort).length
  const landBorderCount = shipments.filter(
    (s) => s.shipment_type === ShipmentType.LandBorder
  ).length
  const airportCount = shipments.filter((s) => s.shipment_type === ShipmentType.Airport).length

  const draftCount = shipments.filter(
    (s) => s.shipment_status === ShipmentWorkflowStatus.Draft
  ).length
  const confirmedCount = shipments.filter(
    (s) => s.shipment_status === ShipmentWorkflowStatus.Confirmed
  ).length
  const inTransitCount = shipments.filter(
    (s) => s.shipment_status === ShipmentWorkflowStatus.InTransit
  ).length
  const arrivedCount = shipments.filter(
    (s) => s.shipment_status === ShipmentWorkflowStatus.Arrived
  ).length
  const closedCount = shipments.filter(
    (s) => s.shipment_status === ShipmentWorkflowStatus.Closed
  ).length
  const cancelledCount = shipments.filter(
    (s) => s.shipment_status === ShipmentWorkflowStatus.Cancelled
  ).length

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatCard title="إجمالي الشحنات" value={totalCount} icon={Package} color="bg-navy-700" />
        <StatCard title="استيراد" value={importCount} icon={ArrowDown} color="bg-blue-600" />
        <StatCard title="تصدير" value={exportCount} icon={ArrowUp} color="bg-green-600" />
        <StatCard title="عبور" value={transitCount} icon={ArrowRightLeft} color="bg-orange-600" />
        <StatCard title="غير مدفوع" value={unpaidCount} icon={AlertCircle} color="bg-red-600" />
        <StatCard
          title="إجمالي الحاويات"
          value={totalContainers}
          icon={Container}
          color="bg-purple-600"
        />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatCard title="ميناء بحري" value={seaPortCount} icon={Anchor} color="bg-blue-600" />
        <StatCard title="حدود برية" value={landBorderCount} icon={MapPin} color="bg-green-600" />
        <StatCard title="مطار" value={airportCount} icon={Plane} color="bg-purple-600" />
        <StatCard title="مسودة" value={draftCount} icon={FileEdit} color="bg-gray-600" />
        <StatCard title="مؤكد" value={confirmedCount} icon={CheckCircle} color="bg-blue-600" />
        <StatCard title="في النقل" value={inTransitCount} icon={Truck} color="bg-yellow-600" />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-3">
        <StatCard title="وصل" value={arrivedCount} icon={Flag} color="bg-green-600" />
        <StatCard title="مغلق" value={closedCount} icon={Lock} color="bg-slate-600" />
        <StatCard title="ملغى" value={cancelledCount} icon={XCircle} color="bg-red-600" />
      </div>
    </div>
  )
}
