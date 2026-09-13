import { useCallback, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Loader2 } from 'lucide-react'
import { useForm, Controller, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/shipments/hooks/useShipments'
import { TransportOrderSelect } from '../shared/TransportOrderSelect'
import { TransportTripPlanningContext } from './TransportTripPlanningContext'
import { TransportTripManifestSection } from './TransportTripManifestSection'
import { TransportTripFleetAssignment } from './TransportTripFleetAssignment'
import { TransportTripIncompleteBanner } from './TransportTripIncompleteBanner'
import { TransportOrderCustomerPriceBlock } from '../orders/EditTransportOrderCustomerPriceDialog'
import {
  createTransportTripSchema,
  type CreateTransportTripFormInput,
} from '../../schemas/transportTrip.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { fromDatetimeLocalValue } from '../../utils/transportOrder.helpers'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import { useCreateTransportTrip } from '../../hooks/useTransportTrips'
import { useTransportOrder } from '../../hooks/useTransportOrders'
import { t } from '@/i18n/t'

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
  const { data: shipment, isLoading: isShipmentLoading } = useShipment(
    canShowShipment ? order?.shipment_id ?? undefined : undefined
  )
  const seaContainer = isSeaContainerCargo(shipment, order ?? null)
  const [showIncompleteHint, setShowIncompleteHint] = useState(false)

  const handleDriverChange = useCallback(
    (id: number | null) => {
      setValue('driver_id', id)
    },
    [setValue]
  )

  const handleVehicleChange = useCallback(
    (id: number | null) => {
      setValue('vehicle_id', id)
    },
    [setValue]
  )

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

  const cancelTo = presetOrderId ? `/transport/orders/${presetOrderId}` : '/transport/trips'

  if (selectedOrderId > 0 && isOrderLoading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-navy-700" />
      </div>
    )
  }

  if (
    order &&
    canShowShipment &&
    isShipmentLoading &&
    !order.shipment?.shipment_mode &&
    !order.shipment?.cargo_form
  ) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-navy-700" />
      </div>
    )
  }

  if (order && seaContainer) {
    return <Navigate to={transportContainerWorkspacePath(order.id)} replace />
  }

  const renderActions = () => (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      <Link to={cancelTo} className="w-full sm:w-auto">
        <Button type="button" variant="outline" className="w-full min-w-0 sm:w-auto sm:min-w-[88px]">
          
          {t('إلغاء')}
        </Button>
      </Link>
      <Button
        type="submit"
        disabled={isPending}
        onClick={handleCreateClick}
        className="w-full min-w-0 bg-[#1B4F9C] hover:bg-[#163d7a] sm:w-auto sm:min-w-[132px]"
      >
        {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
        
        {t('إنشاء الرحلة')}
      </Button>
    </div>
  )

  return (
    <div className="mx-auto max-w-5xl animate-slide-up">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-xs text-slate-500">
              {presetOrderId ? (
                <Link to={`/transport/orders/${presetOrderId}`} className="hover:text-navy-700">
                  
                  {t('أمر النقل')}
                </Link>
              ) : (
                <Link to="/transport/trips" className="hover:text-navy-700">
                  
                  {t('الرحلات')}
                </Link>
              )}
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>{t('تخطيط رحلة')}</span>
            </div>
            <h1 className="text-lg font-bold text-slate-800">{t('إنشاء رحلة')}</h1>
          </div>
          {renderActions()}
        </div>

        {!presetOrderId && (
          <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
            
            {t('لتشغيل شحنات الحاويات البحرية استخدم')}{' '}
            <Link to="/transport/work-queue" className="font-medium text-navy-700 hover:underline">
              
              {t('قائمة العمل')}
            </Link>
            {' '}{t('ثم تشغيل الشحنة. هذه الصفحة مخصصة لأنماط النقل الأخرى.')}
          </p>
        )}

        {!presetOrderId && (
          <section className="card space-y-2 p-4">
            <h2 className="text-sm font-semibold text-slate-800">{t('أمر النقل')}</h2>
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
              <p className="text-sm text-red-500">{errors.transport_order_id.message}</p>
            )}
          </section>
        )}

        {order && <TransportTripPlanningContext order={order} shipment={shipment} />}

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <section className="card space-y-3 p-4 lg:col-span-4">
            <h2 className="text-sm font-semibold text-slate-800">{t('التخطيط')}</h2>
            {order ? (
              <div className="space-y-1.5 rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
                <p className="text-xs text-slate-500">{t('سعر العميل')}</p>
                <TransportOrderCustomerPriceBlock order={order} compact={false} />
                {order.customer_price == null || order.customer_price === '' ? (
                  <p className="text-[11px] text-amber-800">
                    
                    {t('حدّد السعر قبل التنفيذ حتى تكون الفوترة جاهزة.')}
                  </p>
                ) : null}
              </div>
            ) : null}
            <div className="space-y-2">
              <Label className="text-xs text-slate-600">{t('موعد البدء المخطط')}</Label>
              <input type="datetime-local" className="input py-2" {...register('planned_start_at')} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-slate-600">{t('ملاحظات')}</Label>
              <textarea className="input min-h-[72px] py-2" {...register('notes')} />
            </div>
          </section>

          <div className="lg:col-span-8">
            <TransportTripFleetAssignment
              driverId={driverId}
              vehicleId={vehicleId}
              onDriverChange={handleDriverChange}
              onVehicleChange={handleVehicleChange}
              standalone
            />
          </div>
        </div>

        {seaContainer && order && (
          <div className="space-y-2">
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
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
            
            {t('البضاعة ليست حاويات بحرية — لا حاجة لبيان حاويات على هذه الرحلة.')}
          </p>
        )}

        <div className="flex flex-wrap justify-end border-t border-slate-200 pt-3">{renderActions()}</div>
      </form>
    </div>
  )
}
