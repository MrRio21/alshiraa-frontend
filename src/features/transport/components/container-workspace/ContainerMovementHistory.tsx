import { useState } from 'react'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { useTransportOrderContainerMovements } from '../../hooks/useTransportOrders'
import {
  formatMovementHistoryLine,
  formatSupplierCost,
  isExternalMovement,
  isLegacyRentedMovement,
  movementHistoryOrdered,
} from '../../utils/transportMovement.helpers'
import { t } from '@/i18n/t'
import { useCanSeePrices } from '@/hooks/useCanSeePrices'

interface ContainerMovementHistoryProps {
  orderId: number
  containerId: number
  currencyCode?: string | null
}

export function ContainerMovementHistory({
  orderId,
  containerId,
  currencyCode,
}: ContainerMovementHistoryProps) {
  const [open, setOpen] = useState(false)
  const canSeePrices = useCanSeePrices()
  const { data, isLoading, isError } = useTransportOrderContainerMovements(
    orderId,
    containerId,
    open
  )
  const movements = movementHistoryOrdered(data ?? [])

  return (
    <Can permission={TRANSPORT_TRIP_PERMISSIONS.index}>
      <details
        className="mt-1"
        open={open}
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary className="cursor-pointer text-[11px] font-medium text-slate-500 hover:text-navy-700">
          {t('سجل النقل')}
        </summary>
        <div className="mt-1.5 space-y-1.5">
          {isLoading ? (
            <p className="text-[11px] text-slate-400">{t('جارٍ التحميل...')}</p>
          ) : isError ? (
            <p className="text-[11px] text-red-600">{t('تعذر تحميل سجل النقل')}</p>
          ) : movements.length === 0 ? (
            <p className="text-[11px] text-slate-400">{t('لا توجد حركات مسجّلة بعد')}</p>
          ) : (
            movements.map((movement) => {
              const line = formatMovementHistoryLine(movement)
              return (
                <article
                  key={movement.id}
                  className="rounded border border-slate-100 bg-slate-50 px-2 py-1.5"
                  data-testid={`movement-leg-${movement.sequence ?? movement.id}`}
                >
                  <p className="text-[11px] font-semibold text-slate-700">{line.title}</p>
                  <p className="text-xs text-slate-800">{line.route}</p>
                  <p className="text-[11px] text-slate-600">{line.execution}</p>
                  {canSeePrices && isExternalMovement(movement) ? (
                    <p className="text-[11px] text-slate-500">
                      {t('تكلفة الناقل')}: {formatSupplierCost(movement.supplier_cost, currencyCode)}
                    </p>
                  ) : null}
                  {isLegacyRentedMovement(movement) ? (
                    <p className="text-[11px] text-slate-400">{t('للقراءة فقط')}</p>
                  ) : null}
                  <p className="text-[11px] text-slate-500">{line.status}</p>
                  {line.timestamps.map((stamp) => (
                    <p key={stamp} className="text-[11px] text-slate-400">
                      {stamp}
                    </p>
                  ))}
                </article>
              )
            })
          )}
        </div>
      </details>
    </Can>
  )
}
