import { AlertTriangle } from 'lucide-react'
import { FINANCE_TRANSPORT_INVOICE_READ_PERMISSIONS } from '../constants/clientInvoice.constants'
import { t } from '@/i18n/t'

const REQUIRED_READ = [
  {
    permission: FINANCE_TRANSPORT_INVOICE_READ_PERMISSIONS.ordersIndex,
    label: 'عرض قائمة أوامر النقل',
    permissionKey: 'transport-orders.index',
  },
  {
    permission: FINANCE_TRANSPORT_INVOICE_READ_PERMISSIONS.ordersShow,
    label: 'عرض تفاصيل أمر النقل',
    permissionKey: 'transport-orders.show',
  },
  {
    permission: FINANCE_TRANSPORT_INVOICE_READ_PERMISSIONS.billingReadiness,
    label: 'عرض جاهزية الفوترة',
    permissionKey: 'transport-orders.billing-readiness',
  },
] as const

interface Props {
  missingPermissions: string[]
}

export function TransportInvoicePermissionGap({ missingPermissions }: Props) {
  if (missingPermissions.length === 0) return null

  const missingRequired = REQUIRED_READ.filter((item) =>
    missingPermissions.includes(item.permission)
  )

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
        <div className="space-y-2">
          <h2 className="font-semibold text-amber-950">{t('نقص صلاحيات في النظام — لا يمكن تجاوزه من الواجهة')}</h2>
          <p className="text-sm text-amber-900">
            
            {t('دور الحسابات يملك إصدار الفاتورة')}{' '}
            <span className="font-mono text-xs" dir="ltr">
              client-invoices.store
            </span>{' '}
            
            {t('لكنه لا يملك قراءة الحد الأدنى من بيانات أمر النقل وجاهزية الفوترة المطلوبة قبل الإصدار. الواجهة لن تتجاوز هذا النقص ولن تمنح صلاحيات من المتصفح.')}
          </p>
          {missingRequired.length > 0 && (
            <ul className="text-sm text-amber-950 space-y-1 list-disc pe-5">
              {missingRequired.map((item) => (
                <li key={item.permission}>
                  {t(item.label)}{' '}
                  <span className="font-mono text-xs" dir="ltr">
                    {item.permissionKey}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm text-amber-900">
            
            {t('التوصية للخلفية: منح الحسابات صلاحيات قراءة فقط —')}{' '}
            <span className="font-mono text-xs" dir="ltr">
              transport-orders.index
            </span>
            
            {t('،')}{' '}
            <span className="font-mono text-xs" dir="ltr">
              transport-orders.show
            </span>
            
            {t('،')}{' '}
            <span className="font-mono text-xs" dir="ltr">
              transport-orders.billing-readiness
            </span>
            
            {t('. اختياري:')}{' '}
            <span className="font-mono text-xs" dir="ltr">
              transport-orders.cost-summary
            </span>
            
            {t('. لا تُمنح صلاحيات تنفيذ النقل أو تعديل الرحلات/السائقين/المصروفات/إثبات التسليم.')}
          </p>
        </div>
      </div>
    </div>
  )
}
