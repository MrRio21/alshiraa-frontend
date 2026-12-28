import { Link, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Pencil, Truck, IdCard } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { useTransportVehicle } from '../../hooks/useTransportVehicles'
import { TransportEntityStatusBadge } from '../shared/TransportEntityStatusBadge'
import { VehicleDriverAssignmentsPanel } from './VehicleDriverAssignmentsPanel'
import {
  formatVehiclePlate,
  formatVehicleDefaultDriverName,
  getTransportVehicleOwnershipLabel,
} from '../../utils/transportEnums'
import { t } from '@/i18n/t'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-end">{value}</span>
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
    return <div className="p-8 text-center text-slate-500">{t('المركبة غير موجودة')}</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/vehicles" className="hover:text-navy-700 transition-colors">
              
              {t('المركبات')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{t('التفاصيل')}</span>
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
              <Pencil className="h-4 w-4 ms-2" />
              
              {t('تعديل')}
            </Button>
          </Link>
        </Can>
      </div>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">{t('البيانات')}</TabsTrigger>
          <TabsTrigger value="drivers">{t('تاريخ السائقين')}</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-6">
          <div className="card p-6">
            <div className="flex items-center gap-2 mb-4 text-navy-700">
              <Truck className="h-5 w-5" />
              <h2 className="font-semibold text-slate-800">{t('المعلومات الأساسية')}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <DetailRow
                label={t('المركبة:')}
                value={
                  <span dir="ltr" className="font-mono">
                    {vehicle.vehicle_code}
                  </span>
                }
              />
              <DetailRow
                label={t('اللوحة:')}
                value={
                  <span dir="ltr">{formatVehiclePlate(vehicle)}</span>
                }
              />
              <DetailRow label={t('نوع المركبة:')} value={vehicle.vehicle_type ?? '—'} />
              <DetailRow
                label={t('الملكية:')}
                value={getTransportVehicleOwnershipLabel(vehicle.ownership_type)}
              />
              <DetailRow label={t('نوع اللوحة:')} value={vehicle.plate_type ?? '—'} />
              <DetailRow label={t('الناقل:')} value={vehicle.carrier?.name_ar ?? '—'} />
              <DetailRow label={t('الصانع:')} value={vehicle.make ?? '—'} />
              <DetailRow label={t('الموديل:')} value={vehicle.model ?? '—'} />
              <DetailRow label={t('سنة الموديل:')} value={vehicle.model_year ?? '—'} />
              <DetailRow label={t('سعة الوزن:')} value={vehicle.capacity_weight_kg ?? '—'} />
              <DetailRow
                label={t('الحالة:')}
                value={<TransportEntityStatusBadge isActive={vehicle.is_active} />}
              />
              <DetailRow
                label={t('السائق الافتراضي:')}
                value={formatVehicleDefaultDriverName(vehicle.default_driver)}
              />
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-2 mb-4 text-navy-700">
              <IdCard className="h-5 w-5" />
              <h2 className="font-semibold text-slate-800">{t('بيانات الاستمارة')}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <DetailRow label={t('المالك:')} value={vehicle.owner_name || '—'} />
              <DetailRow
                label={t('هوية المالك:')}
                value={<span dir="ltr">{vehicle.owner_id_number || '—'}</span>}
              />
              <DetailRow label={t('المستخدم:')} value={vehicle.registered_user_name || '—'} />
              <DetailRow
                label={t('هوية المستخدم:')}
                value={<span dir="ltr">{vehicle.registered_user_id_number || '—'}</span>}
              />
              <DetailRow
                label={t('رقم الهيكل:')}
                value={<span dir="ltr" className="font-mono">{vehicle.chassis_number || '—'}</span>}
              />
              <DetailRow
                label={t('الرقم التسلسلي:')}
                value={<span dir="ltr">{vehicle.registration_number || '—'}</span>}
              />
              <DetailRow label={t('نوع التسجيل:')} value={vehicle.registration_type || '—'} />
              <DetailRow label={t('اللون:')} value={vehicle.color || '—'} />
              <DetailRow label={t('حمولة المركبة:')} value={vehicle.passenger_capacity ?? '—'} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="drivers">
          <VehicleDriverAssignmentsPanel vehicleId={vehicle.id} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
