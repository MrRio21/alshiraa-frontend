import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { useTransferShipmentStage } from '../../hooks/useClearanceWorkflow'
import { FINANCE_CLOSE_SHIPMENT_PERMISSION } from '../../utils/shipmentFinanceHandoff'
import type { ShipmentStage } from '../../types/shipment.type'
import { t } from '@/i18n/t'

export function CloseShipmentForFinanceButton({
  shipmentId,
  currentStage,
  className,
}: {
  shipmentId: number
  currentStage?: ShipmentStage | string | null
  className?: string
}) {
  const { mutate, isPending } = useTransferShipmentStage(shipmentId, {
    getSuccessMessage: () => t('تم إغلاق الشحنة بعد الحسابات'),
  })

  if (currentStage !== 'closure') return null

  return (
    <Can allOf={['shipment-stages.transfer', FINANCE_CLOSE_SHIPMENT_PERMISSION]}>
      <Button
        type="button"
        className={className ?? 'btn-secondary btn-sm'}
        disabled={isPending}
        onClick={() => mutate({ to_stage: 'closed' })}
      >
        {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
        {t('إغلاق الشحنة')}
      </Button>
    </Can>
  )
}
