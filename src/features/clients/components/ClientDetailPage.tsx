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
} from 'lucide-react'
import { useClient } from '../hooks/useClient'
import {
  getClientStatusLabel,
  getClientStatusStyle,
  getInvoiceTypeLabel,
  getPaymentResponsibilityLabel,
} from '../utils/clientEnums'
import { Button } from '@/components/ui/button'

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
      <span className="font-medium text-slate-800 text-left">{value}</span>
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
    return <div className="p-8 text-center text-slate-500">العميل غير موجود</div>
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/clients" className="hover:text-navy-700 transition-colors">
              العملاء
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>تفاصيل العميل</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{client.name}</h1>
          <p className="text-slate-600 text-sm mt-0.5">{client.name_ar}</p>
          {client.name_en && (
            <p className="text-slate-500 text-sm mt-0.5" dir="ltr">
              {client.name_en}
            </p>
          )}
        </div>
        <Link to={`/clients/${client.id}/edit`}>
          <Button>
            <Pencil className="h-4 w-4 ml-2" />
            تعديل
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <DetailCard icon={<Building2 className="h-5 w-5" />} title="المعلومات الأساسية">
          <div className="space-y-3">
            <DetailRow label="كود العميل:" value={client.client_code} />
            <DetailRow label="الاسم:" value={client.name} />
            <DetailRow
              label="الحالة:"
              value={
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${getClientStatusStyle(client.status)}`}
                >
                  {client.status_label || getClientStatusLabel(client.status)}
                </span>
              }
            />
            <DetailRow label="نشط:" value={client.is_active ? 'نعم' : 'لا'} />
            <DetailRow
              label="نوع الفاتورة:"
              value={client.invoice_type_label || getInvoiceTypeLabel(client.invoice_type)}
            />
            <DetailRow
              label="مسؤولية الدفع:"
              value={
                client.default_payment_responsibility_label ||
                getPaymentResponsibilityLabel(client.default_payment_responsibility)
              }
            />
            {client.group_type && (
              <DetailRow label="نوع المجموعة:" value={client.group_type} />
            )}
            {client.default_agent && (
              <DetailRow
                label="الوكيل الافتراضي:"
                value={
                  <span>
                    {client.default_agent.name_ar}
                    {client.default_agent.name_en && (
                      <span className="text-slate-500 text-xs mr-1" dir="ltr">
                        ({client.default_agent.name_en})
                      </span>
                    )}
                  </span>
                }
              />
            )}
            <DetailRow
              label="جميع الفروع:"
              value={client.show_in_all_branches ? 'نعم' : 'لا'}
            />
          </div>
        </DetailCard>

        <DetailCard icon={<Phone className="h-5 w-5" />} title="معلومات التواصل">
          <div className="space-y-3">
            <DetailRow
              label="الهاتف:"
              value={
                client.phone ? (
                  <span dir="ltr">{client.phone}</span>
                ) : (
                  <span className="text-slate-400">—</span>
                )
              }
            />
            <DetailRow
              label="البريد:"
              value={
                client.email ? (
                  <span dir="ltr">{client.email}</span>
                ) : (
                  <span className="text-slate-400">—</span>
                )
              }
            />
            {client.received_via && (
              <DetailRow label="طريقة الاستلام:" value={client.received_via} />
            )}
          </div>
        </DetailCard>

        <DetailCard icon={<CreditCard className="h-5 w-5" />} title="المعلومات المالية">
          <div className="space-y-3">
            <DetailRow
              label="حد الائتمان:"
              value={
                client.credit_limit != null
                  ? `${client.credit_limit.toLocaleString('ar-SA')} ر.س`
                  : '—'
              }
            />
            <DetailRow
              label="أيام الائتمان:"
              value={client.credit_days ?? '—'}
            />
            {client.vat_number && (
              <DetailRow
                label="الرقم الضريبي:"
                value={<span dir="ltr">{client.vat_number}</span>}
              />
            )}
            {client.cr_number && (
              <DetailRow
                label="السجل التجاري:"
                value={<span dir="ltr">{client.cr_number}</span>}
              />
            )}
            {client.cr_expiry_date && (
              <DetailRow
                label="انتهاء السجل:"
                value={new Date(client.cr_expiry_date).toLocaleDateString('ar-SA')}
              />
            )}
          </div>
        </DetailCard>

        <DetailCard icon={<MapPin className="h-5 w-5" />} title="الموقع">
          <div className="space-y-3">
            <DetailRow
              label="الدولة:"
              value={client.country ?? <span className="text-slate-400">—</span>}
            />
          </div>
        </DetailCard>
      </div>

      {client.notes && (
        <DetailCard icon={<FileText className="h-5 w-5" />} title="ملاحظات">
          <p className="text-sm text-slate-700 leading-relaxed">{client.notes}</p>
        </DetailCard>
      )}

      <div className="flex items-center gap-3 text-sm text-slate-500 pb-4">
        <Calendar className="h-4 w-4" />
        <span>تم الإنشاء: {new Date(client.created_at).toLocaleDateString('ar-SA')}</span>
        <span>•</span>
        <span>آخر تحديث: {new Date(client.updated_at).toLocaleDateString('ar-SA')}</span>
      </div>
    </div>
  )
}
