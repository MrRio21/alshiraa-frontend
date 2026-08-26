import { Loader2, RefreshCw, Truck } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { shipmentKeys } from '@/lib/query-keys'
import {
  useTransportReadiness,
  useTransferShipmentStage,
} from '../../hooks/useClearanceWorkflow'
import {
  getReadinessDetailLabel,
  normalizeReadinessItems,
} from '../../utils/clearanceWorkflowLabels'
import type { ShipmentStage } from '../../types/shipment.type'

interface TransportReadinessCardProps {
  shipmentId: number
  currentStage: ShipmentStage
  enabled?: boolean
}

export function TransportReadinessCard({
  shipmentId,
  currentStage,
  enabled = true,
}: TransportReadinessCardProps) {
  const queryClient = useQueryClient()
  const { data, isLoading, isFetching, refetch } = useTransportReadiness(
    shipmentId,
    enabled
  )
  const { mutate: transfer, isPending } = useTransferShipmentStage(shipmentId)

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
    queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
    refetch()
  }

  if (isLoading) {
    return (
      <div className="card p-6 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-navy-700" />
      </div>
    )
  }

  const ready = Boolean(data?.ready ?? data?.is_ready_for_transport)
  const missing = normalizeReadinessItems(data?.missing_requirements)
  const details = data?.details
  const canTransfer = ready && currentStage === 'follow_up'

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-slate-800">جاهزية النقل</h2>
          <p className="text-sm text-slate-500 mt-1">
            النتيجة من Backend فقط — Cleared غير مطلوب. لا يُنشأ أمر نقل تلقائياً.
          </p>
        </div>
        <Can permission="shipment-transport-readiness.show">
          <Button type="button" variant="outline" disabled={isFetching} onClick={refresh}>
            {isFetching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            تحديث
          </Button>
        </Can>
      </div>

      <div
        className={`rounded-lg p-4 ${
          ready ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'
        }`}
      >
        {ready ? (
          <p className="text-lg font-semibold text-green-800">جاهزة للتحويل إلى النقل</p>
        ) : (
          <p className="text-lg font-semibold text-amber-900">غير جاهزة للنقل</p>
        )}
      </div>

      {missing.length > 0 && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm font-medium text-amber-900 mb-2">متطلبات ناقصة</p>
          <ul className="space-y-1 text-sm text-amber-800">
            {missing.map((item) => (
              <li key={item.code}>✗ {item.message}</li>
            ))}
          </ul>
        </div>
      )}

      {details && (
        <div>
          <p className="text-sm font-medium text-slate-700 mb-2">التفاصيل</p>
          <ul className="space-y-1 text-sm text-slate-600">
            {Object.entries(details)
              .filter(
                ([key, value]) =>
                  typeof value === 'boolean' &&
                  key !== 'category' &&
                  key !== 'required_charge_codes' &&
                  key !== 'missing_charge_codes' &&
                  key !== 'unpaid_charge_codes' &&
                  key !== 'charges'
              )
              .map(([key, value]) => (
                <li key={key}>
                  {getReadinessDetailLabel(key, value as boolean)}
                </li>
              ))}
          </ul>
        </div>
      )}

      {canTransfer && (
        <Can permission="shipment-stages.transfer">
          <Button
            type="button"
            className="btn-primary"
            disabled={isPending}
            onClick={() => transfer({ to_stage: 'transport' })}
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Truck className="w-4 h-4" />
            )}
            نقل إلى النقل
          </Button>
        </Can>
      )}

      {['closed', 'cancelled'].includes(currentStage) && (
        <p className="text-sm text-slate-500">الشحنة في مرحلة نهائية — للعرض فقط</p>
      )}
    </div>
  )
}
