import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Loader2, Route } from 'lucide-react'
import { useForm, Controller, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/shipments/hooks/useShipments'
import { FormSectionCard } from '../shared/FormSectionCard'
import { TransportOrderSelect } from '../shared/TransportOrderSelect'
import { TransportTripPlanningContext } from './TransportTripPlanningContext'
import { TransportTripManifestSection } from './TransportTripManifestSection'
import { TransportTripFleetAssignment } from './TransportTripFleetAssignment'
import { TransportTripIncompleteBanner } from './TransportTripIncompleteBanner'
import {
  createTransportTripSchema,
  type CreateTransportTripFormInput,
} from '../../schemas/transportTrip.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { fromDatetimeLocalValue } from '../../utils/transportOrder.helpers'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { useCreateTransportTrip } from '../../hooks/useTransportTrips'
import { useTransportOrder } from '../../hooks/useTransportOrders'

export function TransportTripCreatePage() {
  const navigate = useNavigate()
  const { orderId: orderIdParam } = useParams()
  const [searchParams] = useSearchParams()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const presetOrderId = orderIdParam
    ? Number.parseInt(orderIdParam, 10)
    : searchParams.get('orderId')
      ? Number.parseInt(searchParams.get('orderId')!, 10)
      : undefined

  const { mutate, isPending } = useCreateTransportTrip()
  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<CreateTransportTripFormInput>({
    resolver: zodResolver(createTransportTripSchema),
    defaultValues: {
      transport_order_id: presetOrderId && presetOrderId > 0 ? presetOrderId : 0,
      planned_start_at: null,
      notes: null,
      driver_id: null,
      vehicle_id: null,
      container_ids: [],
    },
  })

  const selectedOrderId = useWatch({ control, name: 'transport_order_id' })
  const driverId = useWatch({ control, name: 'driver_id' }) ?? null
  const vehicleId = useWatch({ control, name: 'vehicle_id' }) ?? null
  const containerIds = useWatch({ control, name: 'container_ids' }) ?? []

  const { data: order, isLoading: isOrderLoading } = useTransportOrder(
    selectedOrderId && selectedOrderId > 0 ? selectedOrderId : undefined
  )
  const canShowShipment = hasPermission('shipments.show')
  const { data: shipment } = useShipment(
    canShowShipment ? order?.shipment_id ?? undefined : undefined
  )
  const seaContainer = isSeaContainerCargo(shipment, order ?? null)
  const [showIncompleteHint, setShowIncompleteHint] = useState(false)

  const onSubmit = (data: CreateTransportTripFormInput) => {
    mutate(
      {
        transport_order_id: data.transport_order_id,
        planned_start_at: data.planned_start_at
          ? fromDatetimeLocalValue(data.planned_start_at)
          : null,
        notes: data.notes ?? null,
        driver_id: data.driver_id ?? null,
        vehicle_id: data.vehicle_id ?? null,
        container_ids: seaContainer && data.container_ids?.length ? data.container_ids : undefined,
      },
      {
        onSuccess: (created) => navigate(`/transport/trips/${created.id}`),
        onError: (error) => {
          const validationErrors = getValidationErrors(error)
          if (validationErrors) {
            applyServerValidationErrors(validationErrors, setError)
          }
        },
      }
    )
  }

  const handleCreateClick = () => {
    if (seaContainer && containerIds.length === 0) {
      setShowIncompleteHint(true)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-slide-up">
      <div>
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
          {presetOrderId ? (
            <Link to={`/transport/orders/${presetOrderId}`} className="hover:text-navy-700">
              أمر النقل
            </Link>
          ) : (
            <Link to="/transport/trips" className="hover:text-navy-700">
              الرحلات
            </Link>
          )}
          <ChevronLeft className="h-4 w-4" />
          <span>تخطيط رحلة</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">إنشاء رحلة</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {!presetOrderId && (
          <FormSectionCard icon={<Route className="h-5 w-5" />} title="أمر النقل">
            <Controller
              name="transport_order_id"
              control={control}
              render={({ field }) => (
                <TransportOrderSelect
                  value={field.value || null}
                  onChange={(id) => field.onChange(id ?? 0)}
                />
              )}
            />
            {errors.transport_order_id && (
              <p className="mt-2 text-sm text-red-500">{errors.transport_order_id.message}</p>
            )}
          </FormSectionCard>
        )}

        {isOrderLoading && selectedOrderId > 0 && (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        )}

        {order && <TransportTripPlanningContext order={order} shipment={shipment} />}

        <FormSectionCard icon={<Route className="h-5 w-5" />} title="التخطيط">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>موعد البدء المخطط</Label>
              <input type="datetime-local" className="input" {...register('planned_start_at')} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>ملاحظات</Label>
              <textarea className="input min-h-[72px]" {...register('notes')} />
            </div>
          </div>
        </FormSectionCard>

        <TransportTripFleetAssignment
          driverId={driverId}
          vehicleId={vehicleId}
          onDriverChange={(id) => setValue('driver_id', id)}
          onVehicleChange={(id) => setValue('vehicle_id', id)}
          standalone
        />

        {seaContainer && order && (
          <div className="space-y-3">
            <TransportTripIncompleteBanner visible={showIncompleteHint && containerIds.length === 0} />
            <TransportTripManifestSection
              orderId={order.id}
              shipmentId={order.shipment_id}
              selectedIds={containerIds}
              onSelectedIdsChange={(ids) => setValue('container_ids', ids)}
            />
          </div>
        )}

        {order && !seaContainer && (
          <div className="card p-4 text-sm text-slate-600">
            البضاعة ليست حاويات بحرية — لا حاجة لبيان حاويات على هذه الرحلة.
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Link to={presetOrderId ? `/transport/orders/${presetOrderId}` : '/transport/trips'}>
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} onClick={handleCreateClick}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            إنشاء الرحلة
          </Button>
        </div>
      </form>
    </div>
  )
}
