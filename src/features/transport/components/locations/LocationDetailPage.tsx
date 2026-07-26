import { Link, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Pencil, MapPin, Phone } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { useTransportLocation } from '../../hooks/useTransportLocations'
import { TransportEntityStatusBadge } from '../shared/TransportEntityStatusBadge'
import { getTransportLocationTypeLabel } from '../../utils/transportEnums'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left">{value}</span>
    </div>
  )
}

export function LocationDetailPage() {
  const { id } = useParams()
  const locationId = id ? parseInt(id, 10) : 0
  const { data: location, isLoading } = useTransportLocation(locationId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!location) {
    return <div className="p-8 text-center text-slate-500">الموقع غير موجود</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/locations" className="hover:text-navy-700 transition-colors">
              المواقع
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>التفاصيل</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{location.name_ar}</h1>
        </div>
        <Can permission="transport-locations.update">
          <Link to={`/transport/locations/${location.id}/edit`}>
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
            <MapPin className="h-5 w-5" />
            <h2 className="font-semibold text-slate-800">المعلومات الأساسية</h2>
          </div>
          <div className="space-y-3">
            <DetailRow label="الرمز:" value={<span dir="ltr">{location.location_code}</span>} />
            <DetailRow label="النوع:" value={getTransportLocationTypeLabel(location.location_type)} />
            <DetailRow
              label="العميل:"
              value={location.client?.name_ar ?? location.client?.name ?? '—'}
            />
            <DetailRow label="المدينة:" value={location.city} />
            <DetailRow label="الحي:" value={location.district ?? '—'} />
            <DetailRow
              label="الإحداثيات:"
              value={
                location.latitude != null && location.longitude != null ? (
                  <span dir="ltr">
                    {location.latitude}, {location.longitude}
                  </span>
                ) : (
                  '—'
                )
              }
            />
            <DetailRow
              label="يتطلب موعداً:"
              value={location.requires_appointment ? 'نعم' : 'لا'}
            />
            <DetailRow
              label="الحالة:"
              value={
                <TransportEntityStatusBadge status={location.status} label={location.status_label} />
              }
            />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4 text-navy-700">
            <Phone className="h-5 w-5" />
            <h2 className="font-semibold text-slate-800">التواصل</h2>
          </div>
          <div className="space-y-3">
            <DetailRow label="جهة الاتصال:" value={location.contact_name ?? '—'} />
            <DetailRow
              label="الهاتف:"
              value={
                location.contact_phone ? <span dir="ltr">{location.contact_phone}</span> : '—'
              }
            />
          </div>
        </div>
      </div>
    </div>
  )
}
