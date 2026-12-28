import { Link, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Pencil, Building2, Phone, MapPin } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { useTransportCarrier } from '../../hooks/useTransportCarriers'
import { TransportEntityStatusBadge } from '../shared/TransportEntityStatusBadge'
import { t } from '@/i18n/t'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-end">{value}</span>
    </div>
  )
}

export function CarrierDetailPage() {
  const { id } = useParams()
  const carrierId = id ? parseInt(id, 10) : 0
  const { data: carrier, isLoading } = useTransportCarrier(carrierId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!carrier) {
    return <div className="p-8 text-center text-slate-500">{t('مورد النقل غير موجود')}</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/carriers" className="hover:text-navy-700 transition-colors">
              
              {t('موردين النقل')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{t('التفاصيل')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{carrier.name_ar}</h1>
          {carrier.name_en && (
            <p className="text-slate-500 text-sm mt-0.5" dir="ltr">
              {carrier.name_en}
            </p>
          )}
        </div>
        <Can permission="transport-carriers.update">
          <Link to={`/transport/carriers/${carrier.id}/edit`}>
            <Button>
              <Pencil className="h-4 w-4 ms-2" />
              
              {t('تعديل')}
            </Button>
          </Link>
        </Can>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4 text-navy-700">
            <Building2 className="h-5 w-5" />
            <h2 className="font-semibold text-slate-800">{t('المعلومات الأساسية')}</h2>
          </div>
          <div className="space-y-3">
            <DetailRow label={t('الرمز:')} value={<span dir="ltr">{carrier.carrier_code}</span>} />
            <DetailRow
              label={t('الحالة:')}
              value={<TransportEntityStatusBadge isActive={carrier.is_active} />}
            />
            <DetailRow label={t('عدد السائقين:')} value={carrier.drivers_count ?? '—'} />
            <DetailRow label={t('عدد المركبات:')} value={carrier.vehicles_count ?? '—'} />
            <DetailRow
              label={t('المورد المرتبط:')}
              value={
                carrier.supplier
                  ? carrier.supplier.name_ar || carrier.supplier.name || carrier.supplier.code || '—'
                  : t('غير مرتبط بمورد')
              }
            />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4 text-navy-700">
            <Phone className="h-5 w-5" />
            <h2 className="font-semibold text-slate-800">{t('التواصل')}</h2>
          </div>
          <div className="space-y-3">
            <DetailRow label={t('جهة الاتصال:')} value={carrier.contact_person_name ?? '—'} />
            <DetailRow
              label={t('الهاتف:')}
              value={carrier.phone ? <span dir="ltr">{carrier.phone}</span> : '—'}
            />
            <DetailRow
              label={t('البريد:')}
              value={carrier.email ? <span dir="ltr">{carrier.email}</span> : '—'}
            />
          </div>
        </div>

        <div className="card p-6 md:col-span-2">
          <div className="flex items-center gap-2 mb-4 text-navy-700">
            <MapPin className="h-5 w-5" />
            <h2 className="font-semibold text-slate-800">{t('القانوني والموقع')}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <DetailRow label={t('السجل التجاري:')} value={carrier.cr_number ?? '—'} />
            <DetailRow label={t('الرقم الضريبي:')} value={carrier.vat_number ?? '—'} />
            <DetailRow
              label={t('المدينة:')}
              value={carrier.city?.name_ar ?? (carrier.city_id ? `#${carrier.city_id}` : '—')}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
