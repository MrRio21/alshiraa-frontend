import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Package, MapPin, User, DollarSign } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  useCreateTransportOrder,
  useTransportOrder,
  useUpdateTransportOrder,
} from '../../hooks/useTransportOrders'
import {
  transportOrderFormSchema,
  transportOrderFormToPayload,
  type TransportOrderFormInput,
} from '../../schemas/transportOrder.schema'
import {
  TransportExecutionType,
  TransportOrderPriority,
  TransportScope,
  type TransportOrder,
} from '../../types/transportOrder.type'
import {
  fromDatetimeLocalValue,
  isTransportOrderEditable,
  toDatetimeLocalValue,
} from '../../utils/transportOrder.helpers'
import {
  TRANSPORT_EXECUTION_TYPE_OPTIONS,
  TRANSPORT_ORDER_PRIORITY_OPTIONS,
  TRANSPORT_SCOPE_OPTIONS,
} from '../../constants/transportOrder.constants'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { FormSectionCard } from '../shared/FormSectionCard'
import { selectClassName } from '../shared/formUtils'
import { ShipmentSelect } from '../shared/ShipmentSelect'
import { ContainerSelect } from '../shared/ContainerSelect'
import { ClientSelect } from '../shared/ClientSelect'
import { SubClientSelect } from '../shared/SubClientSelect'
import { LocationSelect } from '../shared/LocationSelect'
import { EmployeeUserSelect } from '../shared/EmployeeUserSelect'

const CREATE_DEFAULTS: TransportOrderFormInput = {
  shipment_id: 0,
  container_id: null,
  client_id: null,
  sub_client_id: null,
  pickup_location_id: null,
  delivery_location_id: null,
  execution_type: TransportExecutionType.Company,
  transport_scope: TransportScope.Internal,
  cargo_description: '',
  quantity: null,
  weight_kg: null,
  required_pickup_at: null,
  required_delivery_at: null,
  receiver_name: '',
  receiver_phone: '',
  warehouse_contact_name: '',
  warehouse_contact_phone: '',
  customer_price: null,
  currency_code: 'SAR',
  priority: TransportOrderPriority.Normal,
  instructions: '',
  notes: '',
  assigned_to: null,
}

function toFormValues(order: TransportOrder): TransportOrderFormInput {
  return {
    shipment_id: order.shipment_id,
    container_id: order.container_id ?? null,
    client_id: order.client_id ?? null,
    sub_client_id: order.sub_client_id ?? null,
    pickup_location_id: order.pickup_location_id ?? null,
    delivery_location_id: order.delivery_location_id ?? null,
    execution_type: order.execution_type,
    transport_scope: order.transport_scope,
    cargo_description: order.cargo_description ?? '',
    quantity: order.quantity != null ? Number(order.quantity) : null,
    weight_kg: order.weight_kg != null ? Number(order.weight_kg) : null,
    required_pickup_at: toDatetimeLocalValue(order.required_pickup_at),
    required_delivery_at: toDatetimeLocalValue(order.required_delivery_at),
    receiver_name: order.receiver_name ?? '',
    receiver_phone: order.receiver_phone ?? '',
    warehouse_contact_name: order.warehouse_contact_name ?? '',
    warehouse_contact_phone: order.warehouse_contact_phone ?? '',
    customer_price: order.customer_price != null ? Number(order.customer_price) : null,
    currency_code: order.currency_code ?? 'SAR',
    priority: order.priority,
    instructions: order.instructions ?? '',
    notes: order.notes ?? '',
    assigned_to: order.assigned_to ?? null,
  }
}

export function TransportOrderFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const orderId = id ? parseInt(id, 10) : 0

  const { data: order, isLoading: isLoadingOrder } = useTransportOrder(isEdit ? orderId : undefined)
  const { mutate: createOrder, isPending: isCreating } = useCreateTransportOrder()
  const { mutate: updateOrder, isPending: isUpdating } = useUpdateTransportOrder()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm<TransportOrderFormInput>({
    resolver: zodResolver(transportOrderFormSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  const shipmentId = watch('shipment_id')
  const clientId = watch('client_id')

  useEffect(() => {
    if (order) reset(toFormValues(order))
  }, [order, reset])

  const onSubmit = (data: TransportOrderFormInput) => {
    const payload = transportOrderFormToPayload({
      ...data,
      required_pickup_at: fromDatetimeLocalValue(data.required_pickup_at ?? ''),
      required_delivery_at: fromDatetimeLocalValue(data.required_delivery_at ?? ''),
    })

    const onError = (error: unknown) => {
      const validationErrors = getValidationErrors(error)
      if (validationErrors) {
        applyServerValidationErrors(validationErrors, setError)
      }
    }

    if (isEdit) {
      updateOrder(
        { id: orderId, data: payload },
        {
          onSuccess: (updated) => navigate(`/transport/orders/${updated.id}`),
          onError,
        }
      )
      return
    }

    createOrder(payload, {
      onSuccess: (created) => navigate(`/transport/orders/${created.id}`),
      onError,
    })
  }

  if (isEdit && isLoadingOrder) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingOrder && !order) {
    return <div className="p-8 text-center text-slate-500">طلب النقل غير موجود</div>
  }

  if (isEdit && order && !isTransportOrderEditable(order.status)) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-slate-600">لا يمكن تعديل هذا الطلب في حالته الحالية.</p>
        <Link to={`/transport/orders/${order.id}`}>
          <Button>العودة للتفاصيل</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
          <Link to="/transport/orders" className="hover:text-navy-700 transition-colors">
            طلبات النقل
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>{isEdit ? 'تعديل الطلب' : 'طلب جديد'}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل ${order?.order_number ?? 'طلب النقل'}` : 'إنشاء طلب نقل'}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<Package className="h-5 w-5" />} title="الشحنة والعميل">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label>الشحنة *</Label>
              <Controller
                control={control}
                name="shipment_id"
                render={({ field }) => (
                  <ShipmentSelect
                    value={field.value || null}
                    onChange={(value) => {
                      field.onChange(value ?? 0)
                      setValue('container_id', null)
                    }}
                    onShipmentSelected={(shipment) => {
                      setValue('client_id', shipment.client_id)
                      if (shipment.sub_client_id) {
                        setValue('sub_client_id', shipment.sub_client_id)
                      } else {
                        setValue('sub_client_id', null)
                      }
                    }}
                  />
                )}
              />
              {errors.shipment_id && (
                <p className="text-sm text-red-500">{errors.shipment_id.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>الحاوية</Label>
              <Controller
                control={control}
                name="container_id"
                render={({ field }) => (
                  <ContainerSelect
                    shipmentId={shipmentId || null}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="space-y-2">
              <Label>العميل</Label>
              <Controller
                control={control}
                name="client_id"
                render={({ field }) => (
                  <ClientSelect
                    value={field.value}
                    onChange={(value) => {
                      field.onChange(value)
                      setValue('sub_client_id', null)
                    }}
                  />
                )}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>العميل الفرعي</Label>
              <Controller
                control={control}
                name="sub_client_id"
                render={({ field }) => (
                  <SubClientSelect
                    clientId={clientId}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<MapPin className="h-5 w-5" />} title="المسار والمواعيد">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>موقع التحميل</Label>
              <Controller
                control={control}
                name="pickup_location_id"
                render={({ field }) => (
                  <LocationSelect
                    value={field.value}
                    onChange={field.onChange}
                    selectedLabel={order?.pickup_location?.name}
                    placeholder="اختر موقع التحميل"
                  />
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>موقع التسليم</Label>
              <Controller
                control={control}
                name="delivery_location_id"
                render={({ field }) => (
                  <LocationSelect
                    value={field.value}
                    onChange={field.onChange}
                    selectedLabel={order?.delivery_location?.name}
                    placeholder="اختر موقع التسليم"
                  />
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>موعد التحميل</Label>
              <Input type="datetime-local" {...register('required_pickup_at')} />
            </div>
            <div className="space-y-2">
              <Label>موعد التسليم</Label>
              <Input type="datetime-local" {...register('required_delivery_at')} />
              {errors.required_delivery_at && (
                <p className="text-sm text-red-500">{errors.required_delivery_at.message}</p>
              )}
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<DollarSign className="h-5 w-5" />} title="التجاري والتشغيل">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>نوع التنفيذ</Label>
              <select className={selectClassName} {...register('execution_type', { valueAsNumber: true })}>
                {TRANSPORT_EXECUTION_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>نطاق النقل</Label>
              <select className={selectClassName} {...register('transport_scope', { valueAsNumber: true })}>
                {TRANSPORT_SCOPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>الأولوية</Label>
              <select className={selectClassName} {...register('priority', { valueAsNumber: true })}>
                {TRANSPORT_ORDER_PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>سعر العميل</Label>
              <Input type="number" min={0} step="0.01" {...register('customer_price', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label>رمز العملة</Label>
              <Input maxLength={3} dir="ltr" {...register('currency_code')} />
            </div>
            <div className="space-y-2">
              <Label>الكمية</Label>
              <Input type="number" min={0} step="0.01" {...register('quantity', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label>الوزن (كجم)</Label>
              <Input type="number" min={0} step="0.01" {...register('weight_kg', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>وصف الشحنة</Label>
              <Input {...register('cargo_description')} />
            </div>
            <div className="space-y-2">
              <Label>اسم المستلم</Label>
              <Input {...register('receiver_name')} />
            </div>
            <div className="space-y-2">
              <Label>هاتف المستلم</Label>
              <Input dir="ltr" {...register('receiver_phone')} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>التعليمات</Label>
              <textarea className="input min-h-[80px]" {...register('instructions')} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>ملاحظات</Label>
              <textarea className="input min-h-[80px]" {...register('notes')} />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<User className="h-5 w-5" />} title="المسؤول الداخلي">
          <div className="space-y-2">
            <Label>تعيين مسؤول (اختياري)</Label>
            <Controller
              control={control}
              name="assigned_to"
              render={({ field }) => (
                <EmployeeUserSelect
                  value={field.value}
                  onChange={field.onChange}
                  selectedLabel={order?.assigned_to_user?.name}
                />
              )}
            />
          </div>
        </FormSectionCard>

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isPending}>
            {isPending ? 'جارٍ الحفظ...' : isEdit ? 'حفظ التعديلات' : 'إنشاء الطلب'}
          </Button>
          <Link to={isEdit ? `/transport/orders/${orderId}` : '/transport/orders'}>
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
