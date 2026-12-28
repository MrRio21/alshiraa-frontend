import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Tags } from 'lucide-react'
import {
  useShipmentUpdateStatus,
  useCreateShipmentUpdateStatus,
  useUpdateShipmentUpdateStatus,
} from '../hooks/useShipmentUpdateStatuses'
import {
  shipmentUpdateStatusSchema,
  type ShipmentUpdateStatusFormInput,
} from '../schemas/shipmentUpdateStatus.schema'
import type {
  CreateShipmentUpdateStatusInput,
  UpdateShipmentUpdateStatusInput,
} from '../types/shipmentUpdateStatus.type'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'

const selectClassName = 'input w-full'

const CREATE_DEFAULTS: ShipmentUpdateStatusFormInput = {
  name_ar: '',
  name_en: '',
  color: '#FFAA00',
  is_active: true,
}

export function ShipmentUpdateStatusFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const recordId = id ? parseInt(id, 10) : 0
  const { data: record, isLoading } = useShipmentUpdateStatus(isEdit ? recordId : undefined)
  const { mutate: createItem, isPending: isCreating } = useCreateShipmentUpdateStatus()
  const { mutate: updateItem, isPending: isUpdating } = useUpdateShipmentUpdateStatus()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ShipmentUpdateStatusFormInput>({
    resolver: zodResolver(shipmentUpdateStatusSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (record) {
      reset({
        name_ar: record.name_ar,
        name_en: record.name_en ?? '',
        color: record.color ?? '',
        is_active: record.is_active,
      })
    }
  }, [record, reset])

  const toPayload = (
    data: ShipmentUpdateStatusFormInput
  ): CreateShipmentUpdateStatusInput => ({
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    color: data.color || null,
    is_active: data.is_active,
  })

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof ShipmentUpdateStatusFormInput, {
        type: 'server',
        message: messages[0],
      })
    }
  }

  const onSubmit = (data: ShipmentUpdateStatusFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateItem(
        { id: recordId, data: payload as UpdateShipmentUpdateStatusInput },
        {
          onSuccess: () => navigate('/shipment-update-statuses'),
          onError: applyServerErrors,
        }
      )
    } else {
      createItem(payload, {
        onSuccess: () => navigate('/shipment-update-statuses'),
        onError: applyServerErrors,
      })
    }
  }

  if (isEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-slide-up">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/shipment-update-statuses" className="hover:text-navy-700">
            
            {t('حالات تحديث الشحنة')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل: ${record?.name_ar}` : t('إضافة حالة تحديث')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <Tags className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات الحالة')}</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>
              
              {t('الاسم بالعربية')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('name_ar')} />
            {errors.name_ar && (
              <p className="text-sm text-red-500">{errors.name_ar.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t('الاسم بالإنجليزية')}</Label>
            <Input {...register('name_en')} dir="ltr" />
          </div>
          <div className="space-y-2">
            <Label>{t('اللون')}</Label>
            <Input {...register('color')} dir="ltr" placeholder="#FFAA00" />
            {errors.color && <p className="text-sm text-red-500">{errors.color.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>{t('الحالة')}</Label>
            <select
              className={selectClassName}
              {...register('is_active', {
                setValueAs: selectBoolean,
              })}
            >
              <option value="true">{t('نشط')}</option>
              <option value="false">{t('غير نشط')}</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Link to="/shipment-update-statuses">
            <Button type="button" variant="outline">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[140px]">
            {isPending && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
            {isEdit ? t('حفظ') : t('إنشاء')}
          </Button>
        </div>
      </form>
    </div>
  )
}
