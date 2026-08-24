import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, ChevronLeft, Pencil } from 'lucide-react'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { useContracts } from '@/features/contracts/hooks/useContracts'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  useAcceptTransportRequest,
  useCancelTransportRequest,
  useConvertTransportRequest,
  useDeleteTransportRequest,
  useTransportRequest,
} from '../../hooks/useTransportRequests'
import {
  getTransportRequestPriorityLabel,
  getTransportRequestStatusLabel,
  getTransportRequestStatusVariant,
} from '../../constants/transportRequest.constants'
import { TRANSPORT_EXECUTION_TYPE_OPTIONS } from '../../constants/transportOrder.constants'
import {
  cancelTransportRequestSchema,
  convertTransportRequestSchema,
  type CancelTransportRequestFormInput,
  type ConvertTransportRequestFormInput,
} from '../../schemas/transportRequest.schema'
import { selectClassName } from '../shared/formUtils'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left">{value ?? '—'}</span>
    </div>
  )
}

export function TransportRequestDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const requestId = id ? parseInt(id, 10) : 0
  const { data: request, isLoading, error } = useTransportRequest(requestId)
  const { mutate: accept, isPending: isAccepting } = useAcceptTransportRequest()
  const { mutate: cancel, isPending: isCancelling } = useCancelTransportRequest()
  const { mutate: convert, isPending: isConverting } = useConvertTransportRequest()
  const { mutate: deleteRequest } = useDeleteTransportRequest()
  const [showCancel, setShowCancel] = useState(false)
  const [showConvert, setShowConvert] = useState(false)

  const { data: contractsData } = useContracts({ per_page: 100 })
  const contracts = getPaginatedItems(contractsData)

  const cancelForm = useForm<CancelTransportRequestFormInput>({
    resolver: zodResolver(cancelTransportRequestSchema),
    defaultValues: { notes: '' },
  })

  const convertForm = useForm<ConvertTransportRequestFormInput>({
    resolver: zodResolver(convertTransportRequestSchema),
    defaultValues: {
      execution_type: 'company',
      client_contract_id: null,
      customer_price: null,
      currency_code: 'SAR',
    },
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (error || !request) {
    return (
      <div className="p-8 text-center text-red-500">
        {error ? getErrorMessage(error) : 'الطلب غير موجود'}
      </div>
    )
  }

  const canEdit = request.status === 'new' || request.status === 'accepted'
  const canAccept = request.status === 'new'
  const canConvert = request.status === 'accepted'
  const canDelete =
    (request.status === 'new' || request.status === 'cancelled') && !request.transport_order_id

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/requests" className="hover:text-navy-700">
              طلبات النقل
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>التفاصيل</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-slate-800" dir="ltr">
              {request.request_number ?? `طلب #${request.id}`}
            </h1>
            <StatusBadge
              variant={getTransportRequestStatusVariant(request.status)}
              label={request.status_label ?? getTransportRequestStatusLabel(request.status)}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <Can permission="transport-requests.update">
              <Link to={`/transport/requests/${request.id}/edit`}>
                <Button variant="outline">
                  <Pencil className="h-4 w-4 ml-2" />
                  تعديل
                </Button>
              </Link>
            </Can>
          )}
          {canAccept && (
            <Can permission="transport-requests.accept">
              <Button
                disabled={isAccepting}
                onClick={() => accept(request.id)}
              >
                قبول
              </Button>
            </Can>
          )}
          {canConvert && (
            <Can permission="transport-requests.convert">
              <Button onClick={() => setShowConvert(true)}>تحويل إلى أمر</Button>
            </Can>
          )}
          <Can permission="transport-requests.cancel">
            {request.status !== 'cancelled' && request.status !== 'completed' && (
              <Button variant="outline" onClick={() => setShowCancel(true)}>
                إلغاء
              </Button>
            )}
          </Can>
          {canDelete && (
            <Can permission="transport-requests.destroy">
              <Button
                variant="destructive"
                onClick={() => {
                  if (confirm('حذف الطلب؟')) {
                    deleteRequest(request.id, {
                      onSuccess: () => navigate('/transport/requests'),
                    })
                  }
                }}
              >
                حذف
              </Button>
            </Can>
          )}
        </div>
      </div>

      {request.missing_requirements && request.missing_requirements.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-medium mb-1">متطلبات ناقصة</p>
          <ul className="list-disc pr-5 space-y-1">
            {request.missing_requirements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="card p-6 space-y-3">
        <DetailRow
          label="الشحنة:"
          value={
            request.shipment?.shipment_number ??
            request.shipment?.transaction_number ??
            `#${request.shipment_id}`
          }
        />
        <DetailRow
          label="العميل:"
          value={request.client?.name_ar ?? request.client?.name ?? '—'}
        />
        <DetailRow label="مدينة التحميل:" value={request.pickup_city?.name_ar ?? '—'} />
        <DetailRow label="مدينة التسليم:" value={request.delivery_city?.name_ar ?? '—'} />
        <DetailRow label="فئة البضاعة:" value={request.cargo_category ?? '—'} />
        <DetailRow
          label="الأولوية:"
          value={getTransportRequestPriorityLabel(request.priority)}
        />
        <DetailRow label="ملاحظات:" value={request.notes ?? '—'} />
        {request.transport_order_id && (
          <DetailRow
            label="أمر النقل:"
            value={
              <Link
                to={`/transport/orders/${request.transport_order_id}`}
                className="text-navy-700 hover:underline"
              >
                #{request.transport_order_id}
              </Link>
            }
          />
        )}
      </div>

      {showCancel && (
        <div className="card p-5 space-y-3">
          <h3 className="font-semibold">إلغاء الطلب</h3>
          <form
            onSubmit={cancelForm.handleSubmit((data) =>
              cancel(
                { id: request.id, data },
                {
                  onSuccess: () => setShowCancel(false),
                  onError: (err) => {
                    const ve = getValidationErrors(err)
                    if (ve) applyServerValidationErrors(ve, cancelForm.setError)
                  },
                }
              )
            )}
            className="space-y-3"
          >
            <div className="space-y-2">
              <Label>ملاحظات</Label>
              <textarea className="input min-h-[80px]" {...cancelForm.register('notes')} />
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowCancel(false)}>
                رجوع
              </Button>
              <Button type="submit" disabled={isCancelling} variant="destructive">
                تأكيد الإلغاء
              </Button>
            </div>
          </form>
        </div>
      )}

      {showConvert && (
        <div className="card p-5 space-y-3">
          <h3 className="font-semibold">تحويل إلى أمر نقل</h3>
          <form
            onSubmit={convertForm.handleSubmit((data) =>
              convert(
                {
                  id: request.id,
                  data: {
                    execution_type: data.execution_type,
                    client_contract_id: data.client_contract_id ?? null,
                    customer_price: data.customer_price ?? null,
                    currency_code: data.currency_code || null,
                  },
                },
                {
                  onSuccess: (order) => navigate(`/transport/orders/${order.id}`),
                  onError: (err) => {
                    const ve = getValidationErrors(err)
                    if (ve) applyServerValidationErrors(ve, convertForm.setError)
                  },
                }
              )
            )}
            className="space-y-3"
          >
            <div className="space-y-2">
              <Label>نوع التنفيذ</Label>
              <select {...convertForm.register('execution_type')} className={selectClassName}>
                {TRANSPORT_EXECUTION_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>عقد العميل (اختياري)</Label>
              <select
                className={selectClassName}
                {...convertForm.register('client_contract_id', {
                  setValueAs: (v) => (v === '' || v == null ? null : Number(v)),
                })}
              >
                <option value="">— بدون عقد —</option>
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.contract_number}
                    {c.client?.name_ar ? ` — ${c.client.name_ar}` : ''}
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
                  {...convertForm.register('customer_price', {
                    setValueAs: (v) => (v === '' || v == null ? null : Number(v)),
                  })}
                />
              </div>
              <div className="space-y-2">
                <Label>العملة</Label>
                <Input {...convertForm.register('currency_code')} dir="ltr" />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowConvert(false)}>
                رجوع
              </Button>
              <Button type="submit" disabled={isConverting}>
                تحويل
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
