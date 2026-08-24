import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, ChevronLeft, ClipboardList } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useContracts } from '@/features/contracts/hooks/useContracts'
import { useCreateTransportOrder } from '../../hooks/useTransportOrders'
import { useTransportRequests } from '../../hooks/useTransportRequests'
import {
  transportOrderFormSchema,
  transportOrderFormToPayload,
  type TransportOrderFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { TRANSPORT_EXECUTION_TYPE_OPTIONS } from '../../constants/transportOrder.constants'
import { FormSectionCard } from '../shared/FormSectionCard'
import { selectClassName } from '../shared/formUtils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function TransportOrderFormPage() {
  const navigate = useNavigate()
  const { mutate: createOrder, isPending } = useCreateTransportOrder()
  const { data: requestsData } = useTransportRequests({
    status: 'accepted',
    per_page: 100,
  })
  const requests = getPaginatedItems(requestsData)
  const { data: contractsData } = useContracts({ per_page: 100 })
  const contracts = getPaginatedItems(contractsData)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TransportOrderFormInput>({
    resolver: zodResolver(transportOrderFormSchema),
    defaultValues: {
      transport_request_id: 0,
      execution_type: 'company',
      client_contract_id: null,
      customer_price: null,
      currency_code: 'SAR',
      notes: '',
    },
  })

  const onSubmit = (data: TransportOrderFormInput) => {
    createOrder(transportOrderFormToPayload(data), {
      onSuccess: (created) => navigate(`/transport/orders/${created.id}`),
      onError: (error) => {
        const ve = getValidationErrors(error)
        if (ve) applyServerValidationErrors(ve, setError)
      },
    })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
          <Link to="/transport/orders" className="hover:text-navy-700">
            أوامر النقل
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>إنشاء</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">إنشاء أمر نقل</h1>
        <p className="text-sm text-slate-500 mt-1">
          يُفضّل التحويل من طلب مقبول — الإنشاء المباشر يتطلب طلب نقل مرتبطاً.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<ClipboardList className="h-5 w-5" />} title="بيانات الأمر">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>
                طلب النقل <span className="text-red-500">*</span>
              </Label>
              <select
                className={selectClassName}
                {...register('transport_request_id', { valueAsNumber: true })}
              >
                <option value={0}>— اختر طلباً مقبولاً —</option>
                {requests.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.request_number ?? `#${r.id}`} — شحنة{' '}
                    {r.shipment?.shipment_number ?? r.shipment_id}
                  </option>
                ))}
              </select>
              {errors.transport_request_id && (
                <p className="text-sm text-red-500">{errors.transport_request_id.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>نوع التنفيذ</Label>
              <select {...register('execution_type')} className={selectClassName}>
                {TRANSPORT_EXECUTION_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>عقد العميل</Label>
              <select
                className={selectClassName}
                {...register('client_contract_id', {
                  setValueAs: (v) => (v === '' || v == null ? null : Number(v)),
                })}
              >
                <option value="">— بدون —</option>
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.contract_number}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>سعر العميل</Label>
                <Input
                  type="number"
                  step="0.01"
                  {...register('customer_price', {
                    setValueAs: (v) => (v === '' || v == null ? null : Number(v)),
                  })}
                />
              </div>
              <div className="space-y-2">
                <Label>العملة</Label>
                <Input {...register('currency_code')} dir="ltr" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>ملاحظات</Label>
              <textarea className="input min-h-[80px]" {...register('notes')} />
            </div>
          </div>
        </FormSectionCard>

        <div className="flex justify-end gap-3">
          <Link to="/transport/orders">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            إنشاء
          </Button>
        </div>
      </form>
    </div>
  )
}
