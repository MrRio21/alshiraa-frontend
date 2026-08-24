import { useMemo, useState } from 'react'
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

interface Props {
  orderId: number
  shipmentId?: number | null
  enabled?: boolean
}

export function TransportOrderContainersTab({
  orderId,
  shipmentId,
  enabled = true,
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
      <Can permission="transport-order-containers.store">
        <div className="card p-4 flex flex-wrap items-end gap-3">
          <div className="space-y-2 flex-1 min-w-[240px]">
            <Label>حاوية الشحنة</Label>
            {!shipmentId ? (
              <p className="text-sm text-amber-700">لا يمكن اختيار حاوية بدون شحنة مرتبطة بالأمر</p>
            ) : (
              <ContainerSelect
                shipmentId={shipmentId}
                value={shipmentContainerId}
                onChange={setShipmentContainerId}
                disabled={isAttaching}
              />
            )}
            <p className="text-xs text-slate-500">
              تظهر فقط حاويات شحنة هذا الأمر. التكرار يرفضه Backend (409/422).
            </p>
          </div>
          <Button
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
            ربط حاوية
          </Button>
        </div>
      </Can>

      <div className="table-container">
        <table className="w-full" dir="rtl">
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">المعرف</th>
              <th className="table-header-cell">رقم الحاوية</th>
              <th className="table-header-cell">حاوية الشحنة</th>
              <th className="table-header-cell w-24">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={4} className="table-cell text-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin inline text-navy-700" />
                </td>
              </tr>
            ) : containers.length === 0 ? (
              <tr>
                <td colSpan={4} className="table-cell text-center text-slate-500 py-8">
                  لا توجد حاويات مربوطة
                </td>
              </tr>
            ) : (
              containers.map((c) => (
                <tr key={c.id} className="table-row">
                  <td className="table-cell" dir="ltr">
                    {c.id}
                  </td>
                  <td className="table-cell" dir="ltr">
                    {c.container_number ?? c.shipment_container?.container_number ?? '—'}
                  </td>
                  <td className="table-cell" dir="ltr">
                    {c.shipment_container_id}
                  </td>
                  <td className="table-cell">
                    <Can permission="transport-order-containers.destroy">
                      <button
                        type="button"
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                        disabled={isDetaching}
                        onClick={() => {
                          if (confirm('فصل الحاوية من الأمر؟')) {
                            detach({ orderId, containerId: c.id })
                          }
                        }}
                        title="فصل"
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
