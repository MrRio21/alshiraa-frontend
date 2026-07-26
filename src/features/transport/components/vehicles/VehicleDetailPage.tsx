import { Link, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Pencil, Truck, Calendar } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { useTransportVehicle } from '../../hooks/useTransportVehicles'
import { TransportVehicleStatusBadge } from '../shared/TransportVehicleStatusBadge'
import {
  formatVehiclePlate,
  getTransportVehicleCategoryLabel,
  getTransportVehicleOwnershipLabel,
} from '../../utils/transportEnums'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left">{value}</span>
    </div>
  )
}

export function VehicleDetailPage() {
  const { id } = useParams()
  const vehicleId = id ? parseInt(id, 10) : 0
  const { data: vehicle, isLoading } = useTransportVehicle(vehicleId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!vehicle) {
    return <div className="p-8 text-center text-slate-500">المركبة غير موجودة</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/vehicles" className="hover:text-navy-700 transition-colors">
              المركبات
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>التفاصيل</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800" dir="ltr">
            {formatVehiclePlate(vehicle)}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5" dir="ltr">
            {vehicle.vehicle_code}
          </p>
        </div>
        <Can permission="transport-vehicles.update">
          <Link to={`/transport/vehicles/${vehicle.id}/edit`}>
            <Button>
              <Pencil className="h-4 w-4 ml-2" />
              تعديل
            </Button>
          </Link>
        </Can>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4 text-navy-700">
            <Truck className="h-5 w-5" />
            <h2 className="font-semibold text-slate-800">المعلومات الأساسية</h2>
          </div>
          <div className="space-y-3">
            <DetailRow label="الفئة:" value={getTransportVehicleCategoryLabel(vehicle.vehicle_category)} />
            <DetailRow label="الملكية:" value={getTransportVehicleOwnershipLabel(vehicle.ownership_type)} />
            <DetailRow label="الناقل:" value={vehicle.carrier?.name_ar ?? '—'} />
            <DetailRow
              label="المركبة الأم:"
              value={
                vehicle.parent_vehicle
                  ? `${vehicle.parent_vehicle.vehicle_code} — ${formatVehiclePlate(vehicle.parent_vehicle)}`
                  : '—'
              }
            />
            <DetailRow
              label="الماركة/الموديل:"
              value={[vehicle.make, vehicle.model, vehicle.model_year].filter(Boolean).join(' ') || '—'}
            />
            <DetailRow label="اللون:" value={vehicle.color ?? '—'} />
            <DetailRow
              label="الحالة:"
              value={
                <TransportVehicleStatusBadge status={vehicle.status} label={vehicle.status_label} />
              }
            />
            {vehicle.is_available != null && (
              <DetailRow
                label="التوفر:"
                value={
                  <StatusBadge
                    variant={vehicle.is_available ? 'success' : 'neutral'}
                    label={vehicle.is_available ? 'متاح' : 'غير متاح'}
                  />
                }
              />
            )}
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4 text-navy-700">
            <Calendar className="h-5 w-5" />
            <h2 className="font-semibold text-slate-800">تواريخ الانتهاء</h2>
          </div>
          <div className="space-y-3">
            <DetailRow
              label="التسجيل:"
              value={
                vehicle.registration_expiry_date
                  ? new Date(vehicle.registration_expiry_date).toLocaleDateString('ar-SA')
                  : '—'
              }
            />
            <DetailRow
              label="التأمين:"
              value={
                vehicle.insurance_expiry_date
                  ? new Date(vehicle.insurance_expiry_date).toLocaleDateString('ar-SA')
                  : '—'
              }
            />
            <DetailRow
              label="بطاقة التشغيل:"
              value={
                vehicle.operating_card_expiry_date
                  ? new Date(vehicle.operating_card_expiry_date).toLocaleDateString('ar-SA')
                  : '—'
              }
            />
            <DetailRow
              label="الفحص:"
              value={
                vehicle.inspection_expiry_date
                  ? new Date(vehicle.inspection_expiry_date).toLocaleDateString('ar-SA')
                  : '—'
              }
            />
          </div>
        </div>
      </div>
    </div>
  )
}
