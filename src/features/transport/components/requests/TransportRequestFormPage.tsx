import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import axios from 'axios'
import { Loader2, ChevronLeft, FileInput } from 'lucide-react'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import {
  useCreateTransportRequest,
  useTransportRequest,
  useUpdateTransportRequest,
} from '../../hooks/useTransportRequests'
import {
  transportRequestFormSchema,
  updateTransportRequestSchema,
  type TransportRequestFormInput,
  type UpdateTransportRequestFormInput,
} from '../../schemas/transportRequest.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { TRANSPORT_REQUEST_PRIORITY_OPTIONS } from '../../constants/transportRequest.constants'
import { FormSectionCard } from '../shared/FormSectionCard'
import { ShipmentSelect } from '../shared/ShipmentSelect'
import { selectClassName } from '../shared/formUtils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

export function TransportRequestFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const requestId = id ? parseInt(id, 10) : 0

  const { data: request, isLoading } = useTransportRequest(isEdit ? requestId : undefined)
  const { mutate: createRequest, isPending: isCreating } = useCreateTransportRequest()
  const { mutate: updateRequest, isPending: isUpdating } = useUpdateTransportRequest()
  const isPending = isCreating || isUpdating
  const [createErrorBanner, setCreateErrorBanner] = useState<{
    message: string
    missing: string[]
  } | null>(null)

  function extractMissingRequirements(error: unknown): string[] {
    const fieldErrors = getValidationErrors(error)
    const fromFields = fieldErrors?.missing_requirements
    if (fromFields?.length) return fromFields
    if (!axios.isAxiosError(error)) return []
    const data = error.response?.data as
      | { missing_requirements?: string[]; data?: { missing_requirements?: string[] } }
      | undefined
    return data?.missing_requirements ?? data?.data?.missing_requirements ?? []
  }

  const createForm = useForm<TransportRequestFormInput>({
    resolver: zodResolver(transportRequestFormSchema),
    defaultValues: { shipment_id: 0, priority: 'normal', notes: '' },
  })

  const editForm = useForm<UpdateTransportRequestFormInput>({
    resolver: zodResolver(updateTransportRequestSchema),
    defaultValues: { priority: 'normal', notes: '' },
  })

  useEffect(() => {
    if (request) {
      editForm.reset({
        priority: (request.priority as 'normal' | 'high' | 'urgent') || 'normal',
        notes: request.notes ?? '',
      })
    }
  }, [request, editForm])

  const onCreate = (data: TransportRequestFormInput) => {
    setCreateErrorBanner(null)
    createRequest(
      {
        shipment_id: data.shipment_id,
        priority: data.priority,
        notes: data.notes || null,
      },
      {
        onSuccess: (created) => navigate(`/transport/requests/${created.id}`),
        onError: (error) => {
          const ve = getValidationErrors(error)
          if (ve) applyServerValidationErrors(ve, createForm.setError)
          const missing = extractMissingRequirements(error)
          setCreateErrorBanner({
            message: getErrorMessage(error, 'تعذر إنشاء طلب النقل — الشحنة غير جاهزة أو غير صالحة'),
            missing,
          })
        },
      }
    )
  }

  const onUpdate = (data: UpdateTransportRequestFormInput) => {
    updateRequest(
      {
        id: requestId,
        data: { priority: data.priority, notes: data.notes || null },
      },
      {
        onSuccess: () => navigate(`/transport/requests/${requestId}`),
        onError: (error) => {
          const ve = getValidationErrors(error)
          if (ve) applyServerValidationErrors(ve, editForm.setError)
        },
      }
    )
  }

  if (isEdit && isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && request && request.status !== 'new' && request.status !== 'accepted') {
    return (
      <div className="p-8 text-center text-slate-500">
        يمكن تعديل الطلب فقط وهو بحالة جديد أو مقبول
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
          <Link to="/transport/requests" className="hover:text-navy-700">
            طلبات النقل
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>{isEdit ? 'تعديل' : 'إنشاء'}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? 'تعديل طلب النقل' : 'إنشاء طلب نقل'}
        </h1>
      </div>

      {isEdit ? (
        <form onSubmit={editForm.handleSubmit(onUpdate)} className="space-y-5">
          <FormSectionCard icon={<FileInput className="h-5 w-5" />} title="بيانات الطلب">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>الأولوية</Label>
                <select {...editForm.register('priority')} className={selectClassName}>
                  {TRANSPORT_REQUEST_PRIORITY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>ملاحظات</Label>
                <textarea className="input min-h-[100px]" {...editForm.register('notes')} />
              </div>
            </div>
          </FormSectionCard>
          <div className="flex justify-end gap-3">
            <Link to={`/transport/requests/${requestId}`}>
              <Button type="button" variant="outline">
                إلغاء
              </Button>
            </Link>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              حفظ
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={createForm.handleSubmit(onCreate)} className="space-y-5">
          {createErrorBanner && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 space-y-2">
              <p className="font-medium">{createErrorBanner.message}</p>
              {createErrorBanner.missing.length > 0 && (
                <div>
                  <p className="mb-1">المتطلبات الناقصة:</p>
                  <ul className="list-disc pr-5 space-y-1">
                    {createErrorBanner.missing.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          <FormSectionCard icon={<FileInput className="h-5 w-5" />} title="بيانات الطلب">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>
                  الشحنة <span className="text-red-500">*</span>
                </Label>
                <Controller
                  name="shipment_id"
                  control={createForm.control}
                  render={({ field }) => (
                    <ShipmentSelect
                      value={field.value || null}
                      onChange={(id) => field.onChange(id ?? 0)}
                    />
                  )}
                />
                {createForm.formState.errors.shipment_id && (
                  <p className="text-sm text-red-500">
                    {createForm.formState.errors.shipment_id.message}
                  </p>
                )}
                <p className="text-xs text-slate-500">
                  يتحقق النظام من جاهزية الشحنة للنقل عند الإنشاء
                </p>
              </div>
              <div className="space-y-2">
                <Label>الأولوية</Label>
                <select {...createForm.register('priority')} className={selectClassName}>
                  {TRANSPORT_REQUEST_PRIORITY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>ملاحظات</Label>
                <textarea className="input min-h-[100px]" {...createForm.register('notes')} />
              </div>
            </div>
          </FormSectionCard>
          <div className="flex justify-end gap-3">
            <Link to="/transport/requests">
              <Button type="button" variant="outline">
                إلغاء
              </Button>
            </Link>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              إنشاء الطلب
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
