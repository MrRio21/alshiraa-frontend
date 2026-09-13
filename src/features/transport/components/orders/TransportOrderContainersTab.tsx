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
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import { t } from '@/i18n/t'

interface Props {
  orderId: number
  shipmentId?: number | null
  enabled?: boolean
  showWorkspaceLink?: boolean
}

export function TransportOrderContainersTab({
  orderId,
  shipmentId,
  enabled = true,
  showWorkspaceLink = false,
}: Props) {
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
            
            {t('فتح تشغيل الحاويات')}
          </Link>
        </div>
      ) : null}

      <Can permission="transport-order-containers.store">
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

      <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/80 text-xs text-slate-500">
              <th className="px-4 py-2.5 text-start font-medium">{t('رقم الحاوية')}</th>
              <th className="w-24 px-4 py-2.5 text-start font-medium">{t('إجراء')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={2} className="px-4 py-8 text-center">
                  <Loader2 className="inline h-5 w-5 animate-spin text-navy-700" />
                </td>
              </tr>
            ) : containers.length === 0 ? (
              <tr>
                <td colSpan={2} className="px-4 py-8 text-center text-slate-500">
                  
                  {t('لا توجد حاويات مربوطة')}
                </td>
              </tr>
            ) : (
              containers.map((c) => (
                <tr key={c.id} className="border-t border-slate-100">
                  <td className="px-4 py-2.5 font-mono text-slate-800" dir="ltr">
                    {c.container_number ?? c.shipment_container?.container_number ?? '—'}
                  </td>
                  <td className="px-4 py-2.5">
                    <Can permission="transport-order-containers.destroy">
                      <button
                        type="button"
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        disabled={isDetaching}
                        onClick={() => {
                          if (confirm(t('فصل الحاوية من الأمر؟'))) {
                            detach({ orderId, containerId: c.id })
                          }
                        }}
                        title={t('فصل')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </Can>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
