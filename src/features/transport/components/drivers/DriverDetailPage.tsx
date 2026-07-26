import { Link, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Pencil, Users, IdCard } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { useTransportDriver } from '../../hooks/useTransportDrivers'
import { TransportDriverStatusBadge } from '../shared/TransportDriverStatusBadge'
import { getTransportDriverTypeLabel } from '../../utils/transportEnums'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left">{value}</span>
    </div>
  )
}

export function DriverDetailPage() {
  const { id } = useParams()
  const driverId = id ? parseInt(id, 10) : 0
  const { data: driver, isLoading } = useTransportDriver(driverId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!driver) {
    return <div className="p-8 text-center text-slate-500">السائق غير موجود</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/drivers" className="hover:text-navy-700 transition-colors">
              السائقون
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>التفاصيل</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{driver.name_ar}</h1>
        </div>
        <Can permission="transport-drivers.update">
          <Link to={`/transport/drivers/${driver.id}/edit`}>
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
            <Users className="h-5 w-5" />
            <h2 className="font-semibold text-slate-800">المعلومات الأساسية</h2>
          </div>
          <div className="space-y-3">
            <DetailRow label="الرمز:" value={<span dir="ltr">{driver.driver_code}</span>} />
            <DetailRow label="النوع:" value={getTransportDriverTypeLabel(driver.driver_type)} />
            <DetailRow label="الناقل:" value={driver.carrier?.name_ar ?? '—'} />
            <DetailRow label="الهاتف:" value={driver.phone ? <span dir="ltr">{driver.phone}</span> : '—'} />
            <DetailRow label="الجنسية:" value={driver.nationality ?? '—'} />
            <DetailRow
              label="الحالة:"
              value={
                <TransportDriverStatusBadge status={driver.status} label={driver.status_label} />
              }
            />
            {driver.is_available != null && (
              <DetailRow
                label="التوفر:"
                value={
                  <StatusBadge
                    variant={driver.is_available ? 'success' : 'neutral'}
                    label={driver.is_available ? 'متاح' : 'غير متاح'}
                  />
                }
              />
            )}
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4 text-navy-700">
            <IdCard className="h-5 w-5" />
            <h2 className="font-semibold text-slate-800">الهوية والرخصة</h2>
          </div>
          <div className="space-y-3">
            <DetailRow
              label="رقم الهوية:"
              value={driver.identity_number ? <span dir="ltr">{driver.identity_number}</span> : '—'}
            />
            <DetailRow
              label="انتهاء الهوية:"
              value={
                driver.identity_expiry_date
                  ? new Date(driver.identity_expiry_date).toLocaleDateString('ar-SA')
                  : '—'
              }
            />
            <DetailRow
              label="رقم الرخصة:"
              value={driver.license_number ? <span dir="ltr">{driver.license_number}</span> : '—'}
            />
            <DetailRow
              label="انتهاء الرخصة:"
              value={new Date(driver.license_expiry_date).toLocaleDateString('ar-SA')}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
