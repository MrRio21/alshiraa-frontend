import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, ChevronLeft, Loader2, MapPin, Truck } from 'lucide-react'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CitySelect } from '@/features/cities/components/CitySelect'
import { useShipmentDeliveryDetails } from '@/features/shipments/hooks/useClearanceWorkflow'
import { useAuthStore } from '@/store/authStore'
import {
  useActiveTransportOrderForShipment,
  useCreateTransportOrderFromShipment,
} from '../../hooks/useTransportOrders'
import { useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import {
  createTransportOrderFromShipmentFormToPayload,
  createTransportOrderFromShipmentSchema,
  type CreateTransportOrderFromShipmentFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { formatTransportCityName } from '../../utils/transportOrder.helpers'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { FormSectionCard } from '../shared/FormSectionCard'
import { TransportLocationSelect } from '../shared/TransportLocationSelect'
import { ShipmentOrderContextCard } from './ShipmentOrderContextCard'

const EMPTY_FORM: CreateTransportOrderFromShipmentFormInput = {
  pickup_city_id: 0,
  delivery_city_id: 0,
  pickup_location_id: null,
  pickup_location_url: '',
  delivery_location_id: null,
  location_url: '',
  receiver_name: '',
  receiver_phone: '',
}

export function CreateTransportOrderFromShipmentPage() {
  const { shipmentId: shipmentIdParam } = useParams()
  const shipmentId = shipmentIdParam ? Number.parseInt(shipmentIdParam, 10) : 0
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canListOrders = hasPermission(TRANSPORT_ORDER_PERMISSIONS.index)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const { data: item, isLoading: isItemLoading, isError, error } = useTransportWorkQueueItem(
    shipmentId
  )
  const canShowDelivery = hasPermission('shipment-delivery-details.show')
  const { data: deliveryDetails } = useShipmentDeliveryDetails(
    shipmentId,
    shipmentId > 0 && canShowDelivery
  )
  const {
    activeOrder,
    isLoading: isOrderLookupLoading,
    refetch: refetchActiveOrder,
  } = useActiveTransportOrderForShipment(shipmentId, canListOrders && shipmentId > 0)
  const { mutate: createOrder, isPending } = useCreateTransportOrderFromShipment()

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateTransportOrderFromShipmentFormInput>({
    resolver: zodResolver(createTransportOrderFromShipmentSchema),
    defaultValues: EMPTY_FORM,
  })

  useEffect(() => {
    if (!item) return
    reset({
      pickup_city_id: deliveryDetails?.pickup_city_id ?? 0,
      delivery_city_id: item.delivery.delivery_city_id ?? 0,
      pickup_location_id: null,
      pickup_location_url: '',
      delivery_location_id: null,
      location_url: item.delivery.location_url ?? '',
      receiver_name: item.delivery.recipient_name ?? '',
      receiver_phone: item.delivery.recipient_phone ?? '',
    })
  }, [item, deliveryDetails, reset])

  if (!shipmentId) {
    return <div className="p-8 text-center text-slate-500">الشحنة غير محددة</div>
  }

  if (isItemLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isError || !item) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-3">
        <AlertCircle className="h-12 w-12 text-red-500" />
        <p className="font-medium text-slate-800">تعذر تحميل بيانات الشحنة</p>
        <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
        <Link to="/transport/work-queue" className="btn-primary btn-sm">
          العودة إلى قائمة العمل
        </Link>
      </div>
    )
  }

  if (canListOrders && isOrderLookupLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (activeOrder) {
    return (
      <div className="mx-auto max-w-2xl space-y-5 animate-slide-up">
        <Link
          to="/transport/work-queue"
          className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700"
        >
          <ChevronLeft className="h-4 w-4" />
          قائمة عمل النقل
        </Link>
        <ShipmentOrderContextCard item={item} />
        <div className="card space-y-3 p-5">
          <p className="font-semibold text-slate-800">يوجد أمر نقل نشط لهذه الشحنة</p>
          <p className="text-sm text-slate-500">
            لا يمكن إنشاء أمر آخر قبل إلغاء الأمر الحالي. الرقم:{' '}
            <span dir="ltr" className="font-mono text-slate-800">
              {activeOrder.order_number}
            </span>
          </p>
          <Link to={`/transport/orders/${activeOrder.id}`}>
            <Button type="button">عرض أمر النقل</Button>
          </Link>
        </div>
      </div>
    )
  }

  const onSubmit = (data: CreateTransportOrderFromShipmentFormInput) => {
    setSubmitError(null)
    createOrder(createTransportOrderFromShipmentFormToPayload(shipmentId, data), {
      onSuccess: (created) => navigate(`/transport/orders/${created.id}`),
      onError: (err) => {
        const fieldErrors = getValidationErrors(err)
        if (fieldErrors) applyServerValidationErrors(fieldErrors, setError)
        setSubmitError(getErrorMessage(err, 'فشل إنشاء أمر النقل'))
        if (axios.isAxiosError(err) && err.response?.status === 409) {
          void refetchActiveOrder()
        }
      },
    })
  }

  const pickupFallback = deliveryDetails?.pickup_city
    ? {
        id: deliveryDetails.pickup_city.id,
        name:
          deliveryDetails.pickup_city.name_ar?.trim() ||
          deliveryDetails.pickup_city.name_en?.trim() ||
          `مدينة #${deliveryDetails.pickup_city.id}`,
      }
    : null
  const deliveryFallback = item.delivery.delivery_city
    ? {
        id: item.delivery.delivery_city.id,
        name: formatTransportCityName(item.delivery.delivery_city) ?? `مدينة #${item.delivery.delivery_city.id}`,
      }
    : null

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-slide-up" dir="rtl">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/transport/work-queue" className="hover:text-navy-700">
            قائمة عمل النقل
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>إنشاء أمر نقل</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">إنشاء أمر نقل</h1>
        <p className="mt-1 text-sm text-slate-500">
          تخطيط الاستلام والتسليم لهذه الشحنة. تعديل بيانات التسليم هنا لا يغيّر الشحنة الأصلية.
        </p>
      </div>

      <ShipmentOrderContextCard item={item} />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<MapPin className="h-5 w-5" />} title="الاستلام">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>
                مدينة الاستلام <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="pickup_city_id"
                control={control}
                render={({ field }) => (
                  <CitySelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                    allowEmpty
                    emptyLabel="— اختر مدينة الاستلام —"
                    selectedFallback={pickupFallback}
                  />
                )}
              />
              {errors.pickup_city_id && (
                <p className="text-sm text-red-500">{errors.pickup_city_id.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>موقع الاستلام</Label>
              <Controller
                name="pickup_location_id"
                control={control}
                render={({ field }) => (
                  <TransportLocationSelect
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isPending}
                    placeholder="ميناء / ساحة / مستودع / عميل / أخرى"
                  />
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>رابط خرائط جوجل للاستلام</Label>
              <Input
                dir="ltr"
                placeholder="https://maps.google.com/..."
                {...register('pickup_location_url')}
              />
              {errors.pickup_location_url && (
                <p className="text-sm text-red-500">{errors.pickup_location_url.message}</p>
              )}
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Truck className="h-5 w-5" />} title="التسليم">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>
                مدينة التسليم <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="delivery_city_id"
                control={control}
                render={({ field }) => (
                  <CitySelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                    allowEmpty
                    emptyLabel="— اختر مدينة التسليم —"
                    selectedFallback={deliveryFallback}
                  />
                )}
              />
              {errors.delivery_city_id && (
                <p className="text-sm text-red-500">{errors.delivery_city_id.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>موقع التسليم</Label>
              <Controller
                name="delivery_location_id"
                control={control}
                render={({ field }) => (
                  <TransportLocationSelect
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isPending}
                  />
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>رابط خرائط جوجل للتسليم</Label>
              <Input dir="ltr" placeholder="https://maps.google.com/..." {...register('location_url')} />
              {errors.location_url && (
                <p className="text-sm text-red-500">{errors.location_url.message}</p>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>اسم المستلم</Label>
                <Input {...register('receiver_name')} />
              </div>
              <div className="space-y-2">
                <Label>هاتف المستلم</Label>
                <Input dir="ltr" {...register('receiver_phone')} />
              </div>
            </div>
          </div>
        </FormSectionCard>

        {submitError && (
          <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
            {submitError}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <Link to="/transport/work-queue">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
            إنشاء أمر النقل
          </Button>
        </div>
      </form>
    </div>
  )
}
