import { useEffect } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2 } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/authStore'
import { useTransportOrder, useUpdateTransportOrder } from '../../hooks/useTransportOrders'
import {
  transportOrderToPlanningForm,
  updateTransportOrderPlanningFormToPayload,
  updateTransportOrderPlanningSchema,
  type UpdateTransportOrderPlanningFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import {
  canEditTransportOrderDefaults,
  formatPlanningLocationName,
  formatTransportCityName,
} from '../../utils/transportOrder.helpers'
import {
  transportContainerWorkspacePath,
  transportOrderDetailsPath,
} from '../../utils/containerWorkspace.helpers'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { TransportOrderDefaultPlanningFields } from './TransportOrderDefaultPlanningFields'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import type { TransportOrder } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

function cityFallback(orderCity?: TransportOrder['pickup_city']): { id: number; name: string } | null {
  if (!orderCity?.id) return null
  return {
    id: orderCity.id,
    name: formatTransportCityName(orderCity) ?? `مدينة #${orderCity.id}`,
  }
}

function locationFallback(
  point?: TransportOrder['pickup']
): { id: number; name: string } | null {
  const location = point?.location
  if (!location?.id) return null
  return {
    id: location.id,
    name: formatPlanningLocationName(location) ?? `موقع #${location.id}`,
  }
}

export function EditTransportOrderPage() {
  const { id } = useParams()
  const orderId = id ? Number.parseInt(id, 10) : 0
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canUpdate = hasPermission(TRANSPORT_ORDER_PERMISSIONS.update)
  const fromWorkspace = searchParams.get('from') === 'workspace'
  const { data: order, isLoading, isError } = useTransportOrder(orderId)
  const { mutate, isPending } = useUpdateTransportOrder()

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    setValue,
    formState: { errors },
  } = useForm<UpdateTransportOrderPlanningFormInput>({
    resolver: zodResolver(updateTransportOrderPlanningSchema),
    defaultValues: transportOrderToPlanningForm(
      order ??
        ({
          pickup_city_id: 0,
          delivery_city_id: 0,
        } as TransportOrder)
    ),
  })

  useEffect(() => {
    if (!order) return
    reset(transportOrderToPlanningForm(order))
  }, [order, reset])

  const backTo = fromWorkspace
    ? transportContainerWorkspacePath(orderId)
    : transportOrderDetailsPath(orderId)

  if (!orderId) {
    return <div className="p-8 text-center text-slate-500">{t('أمر النقل غير محدد')}</div>
  }

  if (isLoading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isError || !order) {
    return (
      <div className="flex h-80 flex-col items-center justify-center gap-3">
        <AlertCircle className="h-10 w-10 text-red-500" />
        <p className="font-medium text-slate-800">{t('أمر النقل غير موجود')}</p>
        <Link to="/transport/orders" className="btn-primary btn-sm">
          {t('العودة إلى أوامر النقل')}
        </Link>
      </div>
    )
  }

  if (!canUpdate || !canEditTransportOrderDefaults(order.status)) {
    return (
      <div className="mx-auto max-w-xl space-y-3">
        <h1 className="text-lg font-bold text-slate-800">{t('تعديل بيانات النقل الافتراضية')}</h1>
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {t('لا يمكن تعديل بيانات النقل الافتراضية بعد اكتمال الأمر أو إلغائه.')}
        </p>
        <Link to={backTo} className="btn-secondary btn-sm">
          {t('العودة')}
        </Link>
      </div>
    )
  }

  const onSubmit = (data: UpdateTransportOrderPlanningFormInput) => {
    mutate(
      {
        id: order.id,
        data: updateTransportOrderPlanningFormToPayload(data),
      },
      {
        onSuccess: () => navigate(backTo),
        onError: (error) => {
          const fieldErrors = getValidationErrors(error)
          if (fieldErrors) applyServerValidationErrors(fieldErrors, setError)
        },
      }
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <nav className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <Link to="/transport" className="hover:text-navy-700">
            {t('النقل')}
          </Link>
          <span className="text-slate-300">›</span>
          <Link to={transportOrderDetailsPath(order.id)} className="hover:text-navy-700">
            {t('تفاصيل أمر النقل')}
          </Link>
          <span className="text-slate-300">›</span>
          <span className="text-slate-600">{t('تعديل بيانات النقل الافتراضية')}</span>
        </nav>
        <h1 className="text-lg font-bold text-slate-800">{t('تعديل بيانات النقل الافتراضية')}</h1>
        <p className="mt-1 font-mono text-base font-semibold text-slate-900" dir="ltr">
          {order.order_number}
        </p>
        <div className="mt-2">
          <TransportOrderStatusBadge status={order.status} label={order.status_label} />
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          {t(
            'هذه البيانات تستخدم كإعداد افتراضي للحاويات التي لم يبدأ تشغيلها بعد. الحاويات التي تم تعديل بياناتها بشكل مستقل أو بدأ نقلها لن تتأثر.'
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <TransportOrderDefaultPlanningFields
          control={control}
          register={register}
          setValue={setValue}
          errors={errors}
          disabled={isPending}
          pickupCityFallback={cityFallback(order.pickup?.city ?? order.pickup_city)}
          pickupLocationFallback={locationFallback(order.pickup)}
          deliveryCityFallback={cityFallback(order.delivery?.city ?? order.delivery_city)}
          deliveryLocationFallback={locationFallback(order.delivery)}
        />

        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3">
          <Link to={backTo}>
            <Button type="button" variant="outline">
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('حفظ البيانات الافتراضية')}
          </Button>
        </div>
      </form>
    </div>
  )
}
