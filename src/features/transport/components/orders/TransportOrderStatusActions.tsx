import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/store/authStore'
import {
  useAssignTransportOrder,
  useMarkTransportOrderReady,
} from '../../hooks/useTransportOrders'
import {
  getTransportOrderAvailableActions,
  type TransportOrderActionPermissions,
} from '../../utils/transportOrder.helpers'
import { CancelTransportOrderDialog } from './CancelTransportOrderDialog'
import { TransportDriverSelect } from '../shared/TransportDriverSelect'
import { TransportVehicleSelect } from '../shared/TransportVehicleSelect'
import {
  assignTransportOrderSchema,
  type AssignTransportOrderFormInput,
} from '../../schemas/transportOrder.schema'
import type { TransportOrder } from '../../types/transportOrder.type'

interface TransportOrderStatusActionsProps {
  order: TransportOrder
  layout?: 'inline' | 'stack'
}

function buildPermissions(hasPermission: (permission: string) => boolean): TransportOrderActionPermissions {
  return {
    canView: hasPermission('transport-orders.show'),
    canCreate: hasPermission('transport-orders.store'),
    canUpdate: hasPermission('transport-orders.update'),
    canAssign: hasPermission('transport-orders.assign'),
    canCancel: hasPermission('transport-orders.cancel'),
  }
}

export function TransportOrderStatusActions({
  order,
  layout = 'inline',
}: TransportOrderStatusActionsProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const actions = getTransportOrderAvailableActions(order, buildPermissions(hasPermission))
  const { mutate: markReady, isPending: isMarkingReady } = useMarkTransportOrderReady()
  const { mutate: assign, isPending: isAssigning } = useAssignTransportOrder()

  const [assignOpen, setAssignOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)

  const assignForm = useForm<AssignTransportOrderFormInput>({
    resolver: zodResolver(assignTransportOrderSchema),
    defaultValues: { driver_id: 0, vehicle_id: 0, assigned_to: null },
  })

  const handleMarkReady = () => {
    if (!confirm('تعليم الأمر جاهزاً لإنشاء الرحلات؟')) return
    markReady({ id: order.id })
  }

  const hasAnyAction = actions.canMarkReady || actions.canAssign || actions.canCancel
  if (!hasAnyAction) return null

  const containerClass =
    layout === 'stack' ? 'flex flex-col gap-2' : 'flex flex-wrap items-center gap-2'

  return (
    <>
      <div className={containerClass}>
        <Can permission="transport-orders.update">
          {actions.canMarkReady && (
            <Button type="button" onClick={handleMarkReady} disabled={isMarkingReady}>
              {isMarkingReady ? 'جارٍ التنفيذ...' : 'تعليم جاهز'}
            </Button>
          )}
        </Can>

        <Can permission="transport-orders.assign">
          {actions.canAssign && (
            <Button type="button" variant="outline" onClick={() => setAssignOpen((v) => !v)}>
              تعيين سائق/مركبة
            </Button>
          )}
        </Can>

        <Can permission="transport-orders.cancel">
          {actions.canCancel && (
            <Button type="button" variant="outline" onClick={() => setCancelOpen(true)}>
              إلغاء الأمر
            </Button>
          )}
        </Can>
      </div>

      {assignOpen && (
        <div className="card p-4 mt-3 space-y-3 max-w-lg">
          <h3 className="font-semibold text-sm">تعيين سائق ومركبة</h3>
          <form
            className="space-y-3"
            onSubmit={assignForm.handleSubmit((data) =>
              assign(
                {
                  id: order.id,
                  data: {
                    driver_id: data.driver_id,
                    vehicle_id: data.vehicle_id,
                    assigned_to: data.assigned_to ?? null,
                  },
                },
                { onSuccess: () => setAssignOpen(false) }
              )
            )}
          >
            <div className="space-y-2">
              <Label>السائق</Label>
              <Controller
                name="driver_id"
                control={assignForm.control}
                render={({ field }) => (
                  <TransportDriverSelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                  />
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>المركبة</Label>
              <Controller
                name="vehicle_id"
                control={assignForm.control}
                render={({ field }) => (
                  <TransportVehicleSelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                  />
                )}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" disabled={isAssigning}>
                حفظ التعيين
              </Button>
            </div>
          </form>
        </div>
      )}

      <CancelTransportOrderDialog
        order={order}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
      />
    </>
  )
}
