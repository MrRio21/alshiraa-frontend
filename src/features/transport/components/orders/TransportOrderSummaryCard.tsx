import type { ReactNode } from 'react'
import { ExternalLink, MapPin } from 'lucide-react'
import {
  formatPlanningLocationName,
  formatTransportCityName,
  formatTransportDateTime,
} from '../../utils/transportOrder.helpers'
import {
  getTransportExecutionTypeLabel,
  getTransportLocationTypeLabel,
  getTransportOrderPriorityLabel,
  getTransportOrderSourceLabel,
} from '../../constants/transportOrder.constants'
import { EditTransportOrderDefaultsAction } from './EditTransportOrderDefaultsAction'
import type { TransportOrder, TransportOrderPlanningPoint } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-h-[32px] items-baseline justify-between gap-3 border-b border-slate-100/90 py-1.5 text-sm last:border-0">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className="min-w-0 break-words text-end font-medium text-slate-800">{value}</span>
    </div>
  )
}

function SectionCard({
  title,
  children,
  action,
  description,
  className = '',
}: {
  title: string
  children: ReactNode
  action?: ReactNode
  description?: string
  className?: string
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)] ${className}`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          {description ? <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p> : null}
        </div>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  )
}

function cityFromPoint(
  point: TransportOrderPlanningPoint | null | undefined,
  fallbackCity: TransportOrder['pickup_city']
) {
  return formatTransportCityName(point?.city ?? fallbackCity) ?? '—'
}

function locationFromPoint(point: TransportOrderPlanningPoint | null | undefined) {
  const location = point?.location
  if (!location) return null
  const name = formatPlanningLocationName(location)
  const type = getTransportLocationTypeLabel(location.location_type, location.location_type_label)
  return type && type !== '—' && name ? `${name} — ${type}` : name
}

function MapsLink({ url }: { url?: string | null }) {
  const href = url?.trim()
  if (!href) return <span>—</span>
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-navy-700 hover:underline"
    >
      <MapPin className="h-3.5 w-3.5" />
      {t('فتح الخريطة')}
      <ExternalLink className="h-3 w-3 opacity-60" />
    </a>
  )
}

interface TransportOrderSummaryCardProps {
  order: TransportOrder
}

export function TransportOrderSummaryCard({ order }: TransportOrderSummaryCardProps) {
  const pickup = order.pickup
  const delivery = order.delivery
  const pickupUrl = pickup?.location_url ?? order.pickup_location_url
  const deliveryUrl = delivery?.location_url ?? order.location_url
  const receiverName = delivery?.receiver_name ?? order.receiver_name
  const receiverPhone = delivery?.receiver_phone ?? order.receiver_phone
  const executionLabel =
    order.execution_type_label ??
    (order.execution_type ? getTransportExecutionTypeLabel(order.execution_type) : '—')

  return (
    <div className="space-y-4">
      <SectionCard
        title={t('بيانات النقل الافتراضية')}
        description={t(
          'تُستخدم للحاويات التي لم يبدأ تشغيلها بعد. الحاويات المعدّلة أو التي بدأ نقلها لا تتأثر.'
        )}
        action={<EditTransportOrderDefaultsAction order={order} compact />}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50/80 p-3">
            <p className="mb-1.5 text-xs font-semibold text-navy-700">{t('الاستلام الافتراضي')}</p>
            <DetailRow label={t('المدينة')} value={cityFromPoint(pickup, order.pickup_city)} />
            <DetailRow label={t('الموقع')} value={locationFromPoint(pickup) ?? '—'} />
            <DetailRow label={t('الخريطة')} value={<MapsLink url={pickupUrl} />} />
          </div>
          <div className="rounded-xl bg-slate-50/80 p-3">
            <p className="mb-1.5 text-xs font-semibold text-navy-700">{t('التسليم الافتراضي')}</p>
            <DetailRow label={t('المدينة')} value={cityFromPoint(delivery, order.delivery_city)} />
            <DetailRow label={t('الموقع')} value={locationFromPoint(delivery) ?? '—'} />
            <DetailRow label={t('الخريطة')} value={<MapsLink url={deliveryUrl} />} />
            <DetailRow label={t('اسم المستلم')} value={receiverName || '—'} />
            <DetailRow
              label={t('هاتف المستلم')}
              value={receiverPhone ? <span dir="ltr">{receiverPhone}</span> : '—'}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title={t('التنفيذ والجدولة')}>
        <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          <DetailRow label={t('نوع التنفيذ المخطط')} value={executionLabel} />
          {order.carrier || order.carrier_id ? (
            <DetailRow
              label={t('الناقل الخارجي')}
              value={order.carrier?.name ?? order.carrier?.code ?? `#${order.carrier_id}`}
            />
          ) : null}
          <DetailRow label={t('الأولوية')} value={getTransportOrderPriorityLabel(order.priority)} />
          <DetailRow
            label={t('موعد الاستلام المطلوب')}
            value={order.required_pickup_at ? formatTransportDateTime(order.required_pickup_at) : '—'}
          />
          <DetailRow
            label={t('موعد التسليم المطلوب')}
            value={order.required_delivery_at ? formatTransportDateTime(order.required_delivery_at) : '—'}
          />
          {order.cargo_description ? (
            <DetailRow label={t('وصف البضاعة')} value={order.cargo_description} />
          ) : null}
          {order.quantity != null && order.quantity !== '' ? (
            <DetailRow label={t('الكمية')} value={<span dir="ltr">{String(order.quantity)}</span>} />
          ) : null}
          {order.weight_kg != null && order.weight_kg !== '' ? (
            <DetailRow label={t('الوزن (كجم)')} value={<span dir="ltr">{String(order.weight_kg)}</span>} />
          ) : null}
        </div>
        {order.instructions ? (
          <div className="mt-3 rounded-xl border border-amber-100 bg-amber-50/60 px-3 py-2">
            <p className="text-xs font-semibold text-amber-800">{t('تعليمات للسائق')}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{order.instructions}</p>
          </div>
        ) : null}
      </SectionCard>

      <SectionCard title={t('بيانات السجل')}>
        <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          <DetailRow
            label={t('مصدر الإنشاء')}
            value={getTransportOrderSourceLabel(order.creation_source)}
          />
          <DetailRow label={t('تاريخ الإنشاء')} value={formatTransportDateTime(order.created_at)} />
          <DetailRow label={t('آخر تحديث')} value={formatTransportDateTime(order.updated_at)} />
          {order.created_by_user?.name ? (
            <DetailRow label={t('أنشئ بواسطة')} value={order.created_by_user.name} />
          ) : null}
          {order.cancellation_reason ? (
            <DetailRow label={t('سبب الإلغاء')} value={order.cancellation_reason} />
          ) : null}
          {order.notes ? <DetailRow label={t('ملاحظات')} value={order.notes} /> : null}
        </div>
      </SectionCard>
    </div>
  )
}
