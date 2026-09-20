import { Check, Loader2, X } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useShipmentClosureChecks } from '../../hooks/useClearanceWorkflow'
import type { Shipment, ShipmentStage } from '../../types/shipment.type'
import { isTransportNotRequired, TRANSPORT_NOT_REQUIRED_LABEL_AR } from '../../utils/shipmentTransportRequirement'
import { formatShipmentNumber } from '../../utils/shipmentLabels'
import { DetailNotice, DetailPanel } from '../detail/DetailLayout'
import { t } from '@/i18n/t'

interface ShipmentClosureChecksSectionProps {
  shipment: Shipment
  enabled?: boolean
}

const CHECK_FIELDS = [
  { key: 'transport_completed', label: 'اكتمال النقل' },
  { key: 'pod_received', label: 'استلام POD' },
  { key: 'transport_expenses_completed', label: 'مصاريف النقل' },
  { key: 'payment_requests_completed', label: 'طلبات الدفع' },
  { key: 'operational_documents_completed', label: 'المستندات التشغيلية' },
  { key: 'containers_completed', label: 'الحاويات' },
  { key: 'yard_completed', label: 'الساحة' },
] as const

/** Read-only during clearance workflow — closure is post-transport. */
export function ShipmentClosureChecksSection({
  shipment,
  enabled = true,
}: ShipmentClosureChecksSectionProps) {
  const shipmentId = shipment.id
  const currentStage = shipment.current_stage as ShipmentStage
  const { data, isLoading } = useShipmentClosureChecks(shipmentId, enabled)
  const transportNotRequired =
    isTransportNotRequired(shipment) || data?.transport_flags_applicable === false || data?.transport_required === false
  const visibleChecks = transportNotRequired
    ? CHECK_FIELDS.filter((item) => item.key !== 'transport_completed' && item.key !== 'pod_received')
    : CHECK_FIELDS

  const isEarlyStage = ['operation', 'entry', 'follow_up', 'transport'].includes(currentStage)
  const mismatched =
    data != null && typeof data.shipment_id === 'number' && data.shipment_id !== shipmentId
  const readOnly = isEarlyStage || !data

  if (isLoading) {
    return (
      <DetailPanel title={t('قائمة إغلاق الشحنة')}>
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </DetailPanel>
    )
  }

  return (
    <Can permission="shipment-closure-checks.show">
      <DetailPanel
        title={t('قائمة إغلاق الشحنة')}
        description={`${formatShipmentNumber(shipment)} — ${
          transportNotRequired
            ? t(TRANSPORT_NOT_REQUIRED_LABEL_AR)
            : readOnly
              ? t('للعرض فقط؛ الإغلاق الكامل بعد مرحلة النقل')
              : data
                ? `جاهز للإغلاق: ${data.is_ready_to_close ? t('نعم') : t('لا')}`
                : t('لم يُنشأ سجل الإغلاق بعد')
        }`}
      >
        {mismatched ? (
          <DetailNotice tone="red">
            
            {t('تحذير: سجل الإغلاق لا يطابق الشحنة المفتوحة (سجل #')}{data?.shipment_id} ≠ #{shipmentId})
          </DetailNotice>
        ) : null}

        {!data ? (
          <DetailNotice tone="slate">{t('غير متاح بعد في هذه المرحلة لهذه الشحنة')}</DetailNotice>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {visibleChecks.map(({ key, label }) => {
              const ok = Boolean(data[key])
              return (
                <li
                  key={key}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                    ok
                      ? 'border-emerald-100 bg-emerald-50/70 text-emerald-900'
                      : 'border-slate-100 bg-slate-50 text-slate-600'
                  }`}
                >
                  {ok ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                  ) : (
                    <X className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  {label}
                </li>
              )
            })}
          </ul>
        )}

        {data?.notes ? (
          <p className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-500">{data.notes}</p>
        ) : null}
      </DetailPanel>
    </Can>
  )
}
