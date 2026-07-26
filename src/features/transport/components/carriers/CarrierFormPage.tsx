import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Building2, Phone, MapPin } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { EntityStatus } from '@/features/master-data/types'
import {
  useTransportCarrier,
  useCreateTransportCarrier,
  useUpdateTransportCarrier,
} from '../../hooks/useTransportCarriers'
import { carrierFormSchema, type CarrierFormInput } from '../../schemas/carrier.schema'
import type { TransportCarrier } from '../../types/transportCarrier.types'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { FormSectionCard } from '../shared/FormSectionCard'
import { selectClassName } from '../shared/formUtils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const CREATE_DEFAULTS: CarrierFormInput = {
  carrier_code: '',
  name_ar: '',
  name_en: '',
  contact_person_name: '',
  phone: '',
  email: '',
  cr_number: '',
  vat_number: '',
  country: '',
  city: '',
  address: '',
  status: EntityStatus.Active,
}

function toFormValues(carrier: TransportCarrier): CarrierFormInput {
  return {
    carrier_code: carrier.carrier_code,
    name_ar: carrier.name_ar,
    name_en: carrier.name_en ?? '',
    contact_person_name: carrier.contact_person_name ?? '',
    phone: carrier.phone ?? '',
    email: carrier.email ?? '',
    cr_number: carrier.cr_number ?? '',
    vat_number: carrier.vat_number ?? '',
    country: carrier.country ?? '',
    city: carrier.city ?? '',
    address: carrier.address ?? '',
    status: carrier.status,
  }
}

function toPayload(data: CarrierFormInput, includeStatus: boolean) {
  return {
    carrier_code: data.carrier_code,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    contact_person_name: data.contact_person_name || null,
    phone: data.phone || null,
    email: data.email || null,
    cr_number: data.cr_number || null,
    vat_number: data.vat_number || null,
    country: data.country || null,
    city: data.city || null,
    address: data.address || null,
    ...(includeStatus && data.status !== undefined ? { status: data.status } : {}),
  }
}

export function CarrierFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const carrierId = id ? parseInt(id, 10) : 0

  const { data: carrier, isLoading: isLoadingCarrier } = useTransportCarrier(
    isEdit ? carrierId : undefined
  )
  const { mutate: createCarrier, isPending: isCreating } = useCreateTransportCarrier()
  const { mutate: updateCarrier, isPending: isUpdating } = useUpdateTransportCarrier()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CarrierFormInput>({
    resolver: zodResolver(carrierFormSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (carrier) reset(toFormValues(carrier))
  }, [carrier, reset])

  const onSubmit = (data: CarrierFormInput) => {
    const payload = toPayload(data, isEdit)
    const onError = (error: unknown) => {
      const validationErrors = getValidationErrors(error)
      if (validationErrors) applyServerValidationErrors(validationErrors, setError)
    }

    if (isEdit) {
      updateCarrier(
        { id: carrierId, data: payload },
        { onSuccess: () => navigate('/transport/carriers'), onError }
      )
    } else {
      createCarrier(payload, {
        onSuccess: () => navigate('/transport/carriers'),
        onError,
      })
    }
  }

  if (isEdit && isLoadingCarrier) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingCarrier && !carrier) {
    return <div className="p-8 text-center text-slate-500">شركة النقل غير موجودة</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/carriers" className="hover:text-navy-700 transition-colors">
              شركات النقل
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? 'تعديل' : 'إضافة'}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${carrier?.name_ar}` : 'إضافة شركة نقل'}
          </h1>
        </div>
        <Link to="/transport/carriers">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<Building2 className="h-5 w-5" />} title="المعلومات الأساسية">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                رمز الشركة <span className="text-red-500">*</span>
              </Label>
              <Input {...register('carrier_code')} dir="ltr" placeholder="CAR-001" />
              {errors.carrier_code && (
                <p className="text-sm text-red-500">{errors.carrier_code.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                الاسم بالعربية <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name_ar')} />
              {errors.name_ar && <p className="text-sm text-red-500">{errors.name_ar.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>الاسم بالإنجليزية</Label>
              <Input {...register('name_en')} dir="ltr" />
            </div>
            {isEdit && (
              <div className="space-y-2">
                <Label>الحالة</Label>
                <select
                  {...register('status', { valueAsNumber: true })}
                  className={selectClassName}
                >
                  <option value={EntityStatus.Active}>نشط</option>
                  <option value={EntityStatus.Inactive}>غير نشط</option>
                </select>
              </div>
            )}
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Phone className="h-5 w-5" />} title="معلومات التواصل">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>اسم جهة الاتصال</Label>
              <Input {...register('contact_person_name')} />
            </div>
            <div className="space-y-2">
              <Label>الهاتف</Label>
              <Input {...register('phone')} dir="ltr" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>البريد الإلكتروني</Label>
              <Input {...register('email')} dir="ltr" type="email" />
              {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<MapPin className="h-5 w-5" />} title="العنوان والبيانات القانونية">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>رقم السجل التجاري</Label>
              <Input {...register('cr_number')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>الرقم الضريبي</Label>
              <Input {...register('vat_number')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>الدولة</Label>
              <Input {...register('country')} />
            </div>
            <div className="space-y-2">
              <Label>المدينة</Label>
              <Input {...register('city')} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>العنوان</Label>
              <Input {...register('address')} />
            </div>
          </div>
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/transport/carriers">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            {isEdit ? 'حفظ التعديلات' : 'إنشاء'}
          </Button>
        </div>
      </form>
    </div>
  )
}
