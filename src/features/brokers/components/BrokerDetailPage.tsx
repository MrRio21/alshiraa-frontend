import { Link, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Pencil, Handshake, Phone, Calendar } from 'lucide-react'
import { useBroker } from '../hooks/useBrokers'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import { t } from '@/i18n/t'
import { getDateLocale, localizedName } from '@/i18n/locale'

interface DetailCardProps {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}

function DetailCard({ icon, title, children }: DetailCardProps) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-4 text-navy-700">
        {icon}
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      {children}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-end">{value}</span>
    </div>
  )
}

export function BrokerDetailPage() {
  const { id } = useParams()
  const brokerId = id ? parseInt(id, 10) : 0
  const { data: broker, isLoading } = useBroker(brokerId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!broker) {
    return <div className="p-8 text-center text-slate-500">{t('الوسيط غير موجود')}</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/brokers" className="hover:text-navy-700 transition-colors">
              {t('الوسطاء')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تفاصيل الوسيط')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{localizedName(broker)}</h1>
          {broker.name_en ? (
            <p className="text-slate-500 text-sm mt-0.5" dir="ltr">
              {broker.name_en}
            </p>
          ) : null}
        </div>
        <Can permission="brokers.update">
          <Link to={`/brokers/${broker.id}/edit`}>
            <Button>
              <Pencil className="h-4 w-4 ms-2" />
              {t('تعديل')}
            </Button>
          </Link>
        </Can>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <DetailCard icon={<Handshake className="h-5 w-5" />} title={t('المعلومات الأساسية')}>
          <div className="space-y-3">
            <DetailRow label={t('الاسم (عربي):')} value={broker.name_ar} />
            <DetailRow
              label={t('الاسم (إنجليزي):')}
              value={<span dir="ltr">{broker.name_en}</span>}
            />
            <DetailRow
              label={t('الحالة:')}
              value={
                <StatusBadge
                  variant={isEntityActive(broker) ? 'success' : 'danger'}
                  label={isEntityActive(broker) ? t('نشط') : t('غير نشط')}
                />
              }
            />
          </div>
        </DetailCard>

        <DetailCard icon={<Phone className="h-5 w-5" />} title={t('معلومات التواصل')}>
          <div className="space-y-3">
            <DetailRow
              label={t('الهاتف:')}
              value={
                broker.phone ? (
                  <span dir="ltr">{broker.phone}</span>
                ) : (
                  <span className="text-slate-400">—</span>
                )
              }
            />
            <DetailRow
              label={t('النسبة:')}
              value={
                broker.percentage == null || broker.percentage === '' ? (
                  <span className="text-slate-400">—</span>
                ) : (
                  <span dir="ltr">{`${Number(broker.percentage)}%`}</span>
                )
              }
            />
            <DetailRow
              label={t('العنوان:')}
              value={broker.address?.trim() ? broker.address : <span className="text-slate-400">—</span>}
            />
          </div>
        </DetailCard>
      </div>

      <div className="flex items-center gap-3 text-sm text-slate-500 pb-4">
        <Calendar className="h-4 w-4" />
        <span>
          {t('تم الإنشاء:')} {new Date(broker.created_at).toLocaleDateString(getDateLocale())}
        </span>
        <span>•</span>
        <span>
          {t('آخر تحديث:')} {new Date(broker.updated_at).toLocaleDateString(getDateLocale())}
        </span>
      </div>
    </div>
  )
}
