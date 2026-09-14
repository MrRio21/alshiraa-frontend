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
  User,
  Settings,
} from 'lucide-react'
import { useClient } from '../hooks/useClient'
import {
  getClientActiveLabel,
  getClientActiveStyle,
  getInvoiceTypeLabel,
  getPaymentResponsibilityLabel,
  parseCreditLimit,
} from '../utils/clientEnums'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'
import { ClientAttachmentsSection } from './ClientAttachmentsSection'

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

export function ClientDetailPage() {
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
            <Link to="/clients" className="hover:text-navy-700 transition-colors">
              
              {t('العملاء')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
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
          <Link to={`/clients/${client.id}/edit`}>
            <Button>
              <Pencil className="h-4 w-4 ms-2" />
              
              {t('تعديل')}
            </Button>
          </Link>
        </Can>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <DetailCard icon={<Building2 className="h-5 w-5" />} title={t('المعلومات الأساسية')}>
          <div className="space-y-3">
            <DetailRow label={t('كود العميل:')} value={client.code ?? '—'} />
            <DetailRow label={t('الاسم:')} value={client.name || client.name_ar} />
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
              label={t('نوع الفاتورة:')}
              value={getInvoiceTypeLabel(client.invoice_type)}
            />
            <DetailRow
              label={t('مسؤولية الدفع:')}
              value={getPaymentResponsibilityLabel(client.default_payment_responsibility)}
            />
            {client.group_type && (
              <DetailRow label={t('نوع المجموعة:')} value={client.group_type} />
            )}
            {client.relationship_started_at && (
              <DetailRow
                label={t('بداية التعامل:')}
                value={new Date(client.relationship_started_at).toLocaleDateString(getDateLocale())}
              />
            )}
            <DetailRow
              label={t('جميع الفروع:')}
              value={client.show_in_all_branches ? t('نعم') : t('لا')}
            />
          </div>
        </DetailCard>

        <DetailCard icon={<User className="h-5 w-5" />} title={t('المتابعة والحساب')}>
          <div className="space-y-3">
            <DetailRow
              label={t('مسؤول المتابعة:')}
              value={
                client.default_follow_up_user
                  ? `${client.default_follow_up_user.name} (${client.default_follow_up_user.email})`
                  : client.default_follow_up_user_id
                    ? `#${client.default_follow_up_user_id}`
                    : t('غير مسند')
              }
            />
            <DetailRow
              label={t('المستخدم المرتبط:')}
              value={
                client.user
                  ? `${client.user.name} (${client.user.email})`
                  : client.user_id
                    ? `#${client.user_id}`
                    : '—'
              }
            />
            {client.default_agent && (
              <DetailRow
                label={t('الوكيل الافتراضي:')}
                value={
                  <span>
                    {client.default_agent.name_ar}
                    {client.default_agent.name_en && (
                      <span className="text-slate-500 text-xs me-1" dir="ltr">
                        ({client.default_agent.name_en})
                      </span>
                    )}
                  </span>
                }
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
            {client.received_via && (
              <DetailRow label={t('طريقة الاستلام:')} value={client.received_via} />
            )}
          </div>
        </DetailCard>

        <DetailCard icon={<CreditCard className="h-5 w-5" />} title={t('المعلومات المالية')}>
          <div className="space-y-3">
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
                value={new Date(client.cr_expiry_date).toLocaleDateString(getDateLocale())}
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
              label={t('الوكيل:')}
              value={client.default_agent?.name_ar ?? '—'}
            />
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

      <ClientAttachmentsSection clientId={client.id} allowManage />

      <div className="flex items-center gap-3 text-sm text-slate-500 pb-4">
        <Calendar className="h-4 w-4" />
        <span>{t('تم الإنشاء:')} {new Date(client.created_at).toLocaleDateString(getDateLocale())}</span>
        <span>•</span>
        <span>{t('آخر تحديث:')} {new Date(client.updated_at).toLocaleDateString(getDateLocale())}</span>
      </div>
    </div>
  )
}
