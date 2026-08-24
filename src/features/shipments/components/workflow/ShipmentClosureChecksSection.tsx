import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useShipmentClosureChecks } from '../../hooks/useClearanceWorkflow'
import type { ShipmentStage } from '../../types/shipment.type'

interface ShipmentClosureChecksSectionProps {
  shipmentId: number
  currentStage: ShipmentStage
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
  shipmentId,
  currentStage,
  enabled = true,
}: ShipmentClosureChecksSectionProps) {
  const { data, isLoading } = useShipmentClosureChecks(shipmentId, enabled)

  const isEarlyStage = ['operation', 'entry', 'follow_up', 'transport'].includes(currentStage)
  const readOnly = isEarlyStage || !data

  if (isLoading) {
    return <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
  }

  return (
    <Can permission="shipment-closure-checks.show">
      <div className="card p-6 space-y-3 opacity-90">
        <div>
          <h3 className="font-semibold text-slate-800">قائمة إغلاق الشحنة</h3>
          <p className="text-sm text-slate-500">
            {readOnly
              ? 'للعرض فقط — الإغلاق الكامل بعد مرحلة النقل'
              : data
                ? `جاهز للإغلاق: ${data.is_ready_to_close ? 'نعم' : 'لا'}`
                : 'لم يُنشأ سجل الإغلاق بعد'}
          </p>
        </div>

        {!data ? (
          <p className="text-sm text-slate-400">غير متاح في مرحلة التخليص</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {CHECK_FIELDS.map(({ key, label }) => (
              <li key={key} className="flex items-center gap-2">
                <input type="checkbox" checked={Boolean(data[key])} disabled readOnly />
                <span className={data[key] ? 'text-green-700' : 'text-slate-600'}>{label}</span>
              </li>
            ))}
          </ul>
        )}

        {data?.notes && (
          <p className="text-sm text-slate-500 border-t pt-2">{data.notes}</p>
        )}
      </div>
    </Can>
  )
}
