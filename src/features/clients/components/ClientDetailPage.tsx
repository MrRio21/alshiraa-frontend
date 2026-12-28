import { formatDate } from '@/lib/formatDate'
import { Link, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  Pencil,
  Building2,
  Phone,
  MapPin,
  CreditCard,
  FileText,
  Calendar,
  Settings,
} from 'lucide-react'
import { useClient } from '../hooks/useClient'
import type { ClientPageProps } from '../types/clientPage.type'
import {
  getClientActiveLabel,
  getClientActiveStyle,
  getClientPaymentType,
  getInvoiceTypeLabel,
  parseCreditLimit,
} from '../utils/clientEnums'
import { PartyBalanceCard } from '@/features/parties/components/PartyBalanceCard'
import { PartySideBadges } from '@/features/parties/components/PartySideBadges'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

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

export function ClientDetailPage({ basePath = '/clients' }: ClientPageProps) {
  const { id } = useParams()
  const clientId = id ? parseInt(id, 10) : 0
  const { data: client, isLoading } = useClient(clientId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!client) {
    return <div className="p-8 text-center text-slate-500">{t('العميل غير موجود')}</div>
  }

  const creditLimit = parseCreditLimit(client.credit_limit)

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to={basePath} className="hover:text-navy-700 transition-colors">
              
              {t('العملاء')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{t('تفاصيل العميل')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{client.name || client.name_ar}</h1>
          <p className="text-slate-600 text-sm mt-0.5">{client.name_ar}</p>
          {client.name_en && (
            <p className="text-slate-500 text-sm mt-0.5" dir="ltr">
              {client.name_en}
            </p>
          )}
        </div>
        <Can permission="clients.update">
          <Link to={`${basePath}/${client.id}/edit`}>
            <Button>
              <Pencil className="h-4 w-4 ms-2" />
              
              {t('تعديل')}
            </Button>
          </Link>
        </Can>
      </div>

      <PartyBalanceCard kind="clients" id={client.id} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <DetailCard icon={<Building2 className="h-5 w-5" />} title={t('المعلومات الأساسية')}>
          <div className="space-y-3">
            <DetailRow label={t('كود العميل:')} value={client.code ?? '—'} />
            <DetailRow label={t('الاسم:')} value={client.name || client.name_ar} />
            <DetailRow
              label={t('النوع:')}
              value={client.legal_type === 'person' ? t('شخص') : client.legal_type === 'company' ? t('شركة') : t('غير محدد')}
            />
            {client.identity_number && (
              <DetailRow label={t('رقم الهوية / الإقامة:')} value={<span dir="ltr">{client.identity_number}</span>} />
            )}
            <DetailRow
              label={t('الحالة:')}
              value={
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${getClientActiveStyle(client.is_active)}`}
                >
                  {getClientActiveLabel(client.is_active)}
                </span>
              }
            />
            <DetailRow
              label={t('يتعامل مع:')}
              value={<PartySideBadges party={client} />}
            />
            <DetailRow
              label={t('نوع الفاتورة:')}
              value={getInvoiceTypeLabel(client.invoice_type)}
            />
            {client.relationship_started_at && (
              <DetailRow
                label={t('بداية التعامل:')}
                value={formatDate(client.relationship_started_at)}
              />
            )}
          </div>
        </DetailCard>

        <DetailCard icon={<Phone className="h-5 w-5" />} title={t('معلومات التواصل')}>
          <div className="space-y-3">
            <DetailRow
              label={t('الهاتف:')}
              value={client.phone ? <span dir="ltr">{client.phone}</span> : '—'}
            />
            <DetailRow
              label={t('البريد:')}
              value={client.email ? <span dir="ltr">{client.email}</span> : '—'}
            />
          </div>
        </DetailCard>

        <DetailCard icon={<CreditCard className="h-5 w-5" />} title={t('المعلومات المالية')}>
          <div className="space-y-3">
            {basePath === '/yard-clients' && (
              <DetailRow
                label={t('طريقة الدفع:')}
                value={getClientPaymentType(client) === 'credit' ? t('آجل') : t('نقدي')}
              />
            )}
            <DetailRow
              label={t('حد الائتمان:')}
              value={
                creditLimit != null
                  ? `${creditLimit.toLocaleString(getDateLocale())} ر.س`
                  : '—'
              }
            />
            <DetailRow label={t('أيام الائتمان:')} value={client.credit_days ?? '—'} />
            {client.tax_number && (
              <DetailRow
                label={t('الرقم الضريبي:')}
                value={<span dir="ltr">{client.tax_number}</span>}
              />
            )}
            {client.commercial_registration && (
              <DetailRow
                label={t('السجل التجاري:')}
                value={<span dir="ltr">{client.commercial_registration}</span>}
              />
            )}
            {client.cr_expiry_date && (
              <DetailRow
                label={t('انتهاء السجل:')}
                value={formatDate(client.cr_expiry_date)}
              />
            )}
            {client.account_number && (
              <DetailRow
                label={t('رقم الحساب:')}
                value={<span dir="ltr">{client.account_number}</span>}
              />
            )}
          </div>
        </DetailCard>

        <DetailCard icon={<MapPin className="h-5 w-5" />} title={t('الموقع')}>
          <div className="space-y-3">
            <DetailRow
              label={t('الدولة:')}
              value={
                client.country?.name_ar ??
                (client.country_id ? `#${client.country_id}` : '—')
              }
            />
            {client.address && <DetailRow label={t('العنوان:')} value={client.address} />}
          </div>
        </DetailCard>

        <DetailCard icon={<Settings className="h-5 w-5" />} title={t('إعدادات')}>
          <div className="space-y-3">
            <DetailRow
              label={t('إظهار في جميع الفروع:')}
              value={client.show_in_all_branches ? t('نعم') : t('لا')}
            />
          </div>
        </DetailCard>
      </div>

      {client.notes && (
        <DetailCard icon={<FileText className="h-5 w-5" />} title={t('ملاحظات')}>
          <p className="text-sm text-slate-700 leading-relaxed">{client.notes}</p>
        </DetailCard>
      )}

      <div className="flex items-center gap-3 text-sm text-slate-500 pb-4">
        <Calendar className="h-4 w-4" />
        <span>{t('تم الإنشاء:')} {formatDate(client.created_at)}</span>
        <span>•</span>
        <span>{t('آخر تحديث:')} {formatDate(client.updated_at)}</span>
      </div>
    </div>
  )
}
