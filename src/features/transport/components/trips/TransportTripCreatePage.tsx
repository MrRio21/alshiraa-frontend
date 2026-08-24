import { useEffect } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Loader2, Route } from 'lucide-react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { FormSectionCard } from '../shared/FormSectionCard'
import { TransportOrderSelect } from '../shared/TransportOrderSelect'
import { TransportDriverSelect } from '../shared/TransportDriverSelect'
import { TransportVehicleSelect } from '../shared/TransportVehicleSelect'
import {
  createTransportTripSchema,
  type CreateTransportTripFormInput,
} from '../../schemas/transportTrip.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { fromDatetimeLocalValue } from '../../utils/transportOrder.helpers'
import { useCreateTransportTrip } from '../../hooks/useTransportTrips'

export function TransportTripCreatePage() {
  const navigate = useNavigate()
  const { orderId: orderIdParam } = useParams()
  const [searchParams] = useSearchParams()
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
    },
  })

  useEffect(() => {
    if (presetOrderId && presetOrderId > 0) {
      setValue('transport_order_id', presetOrderId)
    }
  }, [presetOrderId, setValue])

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

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
          <Link to="/transport/trips" className="hover:text-navy-700">
            الرحلات
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>إنشاء</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">إنشاء رحلة</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<Route className="h-5 w-5" />} title="بيانات الرحلة">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>
                أمر النقل <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="transport_order_id"
                control={control}
                render={({ field }) => (
                  <TransportOrderSelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                    disabled={!!presetOrderId}
                  />
                )}
              />
              {errors.transport_order_id && (
                <p className="text-sm text-red-500">{errors.transport_order_id.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>موعد البدء المخطط</Label>
              <input
                type="datetime-local"
                className="input"
                {...register('planned_start_at')}
              />
            </div>
            <div className="space-y-2">
              <Label>السائق (اختياري)</Label>
              <Controller
                name="driver_id"
                control={control}
                render={({ field }) => (
                  <TransportDriverSelect
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>المركبة (اختياري)</Label>
              <Controller
                name="vehicle_id"
                control={control}
                render={({ field }) => (
                  <TransportVehicleSelect
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>ملاحظات</Label>
              <textarea className="input min-h-[80px]" {...register('notes')} />
            </div>
          </div>
        </FormSectionCard>

        <div className="flex justify-end gap-3">
          <Link to="/transport/trips">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            إنشاء الرحلة
          </Button>
        </div>
      </form>
    </div>
  )
}
