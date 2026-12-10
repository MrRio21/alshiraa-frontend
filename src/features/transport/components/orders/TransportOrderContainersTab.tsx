import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { ContainerSelect } from '../shared/ContainerSelect'
import {
  useAttachTransportOrderContainer,
  useDetachTransportOrderContainer,
  useTransportOrderContainers,
} from '../../hooks/useTransportOrders'
import { TRANSPORT_ORDER_CONTAINER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { useCanSeePrices } from '@/hooks/useCanSeePrices'
import {
  containerNumberLabel,
  getContainerOperationalStatusLabel,
  transportContainerWorkspacePath,
} from '../../utils/containerWorkspace.helpers'
import {
  containerPlanningSourceLabel,
  formatContainerCustomerPrice,
  formatContainerDestination,
  formatContainerReceiver,
  isContainerPlanningLocked,
} from '../../utils/transportOrderContainer.helpers'
import { t } from '@/i18n/t'

interface Props {
  orderId: number
  shipmentId?: number | null
  enabled?: boolean
  showWorkspaceLink?: boolean
  currencyCode?: string | null
}

export function TransportOrderContainersTab({
  orderId,
  shipmentId,
  enabled = true,
  showWorkspaceLink = false,
  currencyCode,
}: Props) {
  const canSeePrices = useCanSeePrices()
  const { data: containers = [], isLoading } = useTransportOrderContainers(orderId, enabled)
  const { mutate: attach, isPending: isAttaching } = useAttachTransportOrderContainer()
  const { mutate: detach, isPending: isDetaching } = useDetachTransportOrderContainer()
  const [shipmentContainerId, setShipmentContainerId] = useState<number | null>(null)

  const attachedIds = useMemo(
    () => new Set(containers.map((c) => c.shipment_container_id).filter(Boolean)),
    [containers]
  )

  return (
    <div className="space-y-4">
      {showWorkspaceLink ? (
        <div className="flex justify-end">
          <Link
            to={transportContainerWorkspacePath(orderId)}
            className="text-sm text-navy-700 hover:underline"
          >
            {t('تشغيل الحاويات')}
          </Link>
        </div>
      ) : null}

      <Can permission={TRANSPORT_ORDER_CONTAINER_PERMISSIONS.store}>
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200/70 bg-white p-4">
          <div className="min-w-0 flex-1 space-y-2">
            <Label>{t('حاوية الشحنة')}</Label>
            {!shipmentId ? (
              <p className="text-sm text-amber-700">{t('لا يمكن اختيار حاوية بدون شحنة مرتبطة بالأمر')}</p>
            ) : (
              <ContainerSelect
                shipmentId={shipmentId}
                value={shipmentContainerId}
                onChange={setShipmentContainerId}
                disabled={isAttaching}
              />
            )}
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={
              isAttaching ||
              !shipmentContainerId ||
              attachedIds.has(shipmentContainerId)
            }
            onClick={() => {
              if (!shipmentContainerId) return
              attach(
                { orderId, data: { shipment_container_id: shipmentContainerId } },
                { onSuccess: () => setShipmentContainerId(null) }
              )
            }}
          >
            {t('ربط حاوية')}
          </Button>
        </div>
      </Can>

      <div className="overflow-x-auto rounded-xl border border-slate-200/70 bg-white">
        <table className="w-full min-w-[44rem] text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/80 text-xs text-slate-500">
              <th className="px-4 py-2.5 text-start font-medium">{t('رقم الحاوية')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('الحالة')}</th>
              {canSeePrices ? <th className="px-4 py-2.5 text-start font-medium">{t('سعر النقل')}</th> : null}
              <th className="px-4 py-2.5 text-start font-medium">{t('الوجهة')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('المستلم')}</th>
              <th className="w-24 px-4 py-2.5 text-start font-medium">{t('إجراء')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={canSeePrices ? 6 : 5} className="px-4 py-8 text-center">
                  <Loader2 className="inline h-5 w-5 animate-spin text-navy-700" />
                </td>
              </tr>
            ) : containers.length === 0 ? (
              <tr>
                <td colSpan={canSeePrices ? 6 : 5} className="px-4 py-8 text-center text-slate-500">
                  {t('لا توجد حاويات مربوطة')}
                </td>
              </tr>
            ) : (
              containers.map((container) => {
                const locked = isContainerPlanningLocked(container.operational_status)
                return (
                  <tr key={container.id} className="border-t border-slate-100 align-top">
                    <td className="px-4 py-2.5 font-mono text-slate-800" dir="ltr">
                      {containerNumberLabel({
                        container_number:
                          container.container_number ?? container.shipment_container?.container_number,
                        shipment_container_id: container.shipment_container_id,
                      })}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {getContainerOperationalStatusLabel(container.operational_status || 'unplanned')}
                    </td>
                    {canSeePrices ? (
                      <td className="px-4 py-2.5 text-slate-800">
                        {formatContainerCustomerPrice(container.customer_price, currencyCode)}
                      </td>
                    ) : null}
                    <td className="px-4 py-2.5 text-slate-700">
                      <p>{formatContainerDestination(container)}</p>
                      <p className="text-[11px] text-slate-400">{containerPlanningSourceLabel(container)}</p>
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{formatContainerReceiver(container)}</td>
                    <td className="px-4 py-2.5">
                      {locked ? null : (
                        <Can permission={TRANSPORT_ORDER_CONTAINER_PERMISSIONS.destroy}>
                          <button
                            type="button"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            disabled={isDetaching}
                            onClick={() => {
                              if (confirm(t('فصل الحاوية من الأمر؟'))) {
                                detach({ orderId, containerId: container.id })
                              }
                            }}
                            title={t('فصل')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </Can>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
