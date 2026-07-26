import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, MapPin, Phone } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { EntityStatus } from '@/features/master-data/types'
import {
  useTransportLocation,
  useCreateTransportLocation,
  useUpdateTransportLocation,
} from '../../hooks/useTransportLocations'
import { locationFormSchema, type LocationFormInput } from '../../schemas/location.schema'
import type { TransportLocation } from '../../types/transportLocation.types'
import { TransportLocationType } from '../../types/transportLocation.types'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import {
  locationTypeUsesClient,
  TRANSPORT_LOCATION_TYPE_OPTIONS,
} from '../../utils/transportEnums'
import { FormSectionCard } from '../shared/FormSectionCard'
import { selectClassName } from '../shared/formUtils'
import { ClientSelect } from '../shared/ClientSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const CREATE_DEFAULTS: LocationFormInput = {
  client_id: null,
  location_code: '',
  name_ar: '',
  name_en: '',
  location_type: TransportLocationType.Warehouse,
  city: '',
  district: '',
  latitude: null,
  longitude: null,
  contact_name: '',
  contact_phone: '',
  requires_appointment: false,
  status: EntityStatus.Active,
}

function toFormValues(location: TransportLocation): LocationFormInput {
  return {
    client_id: location.client_id,
    location_code: location.location_code,
    name_ar: location.name_ar,
    name_en: location.name_en ?? '',
    location_type: location.location_type,
    city: location.city,
    district: location.district ?? '',
    latitude: location.latitude,
    longitude: location.longitude,
    contact_name: location.contact_name ?? '',
    contact_phone: location.contact_phone ?? '',
    requires_appointment: location.requires_appointment,
    status: location.status,
  }
}

function toPayload(data: LocationFormInput, includeStatus: boolean) {
  const usesClient = locationTypeUsesClient(data.location_type)
  return {
    location_code: data.location_code,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    location_type: data.location_type,
    city: data.city,
    district: data.district || null,
    latitude: data.latitude ?? null,
    longitude: data.longitude ?? null,
    contact_name: data.contact_name || null,
    contact_phone: data.contact_phone || null,
    requires_appointment: data.requires_appointment ?? false,
    client_id: usesClient ? (data.client_id ?? null) : (data.client_id ?? null),
    ...(includeStatus && data.status !== undefined ? { status: data.status } : {}),
  }
}

export function LocationFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const locationId = id ? parseInt(id, 10) : 0

  const { data: location, isLoading: isLoadingLocation } = useTransportLocation(
    isEdit ? locationId : undefined
  )
  const { mutate: createLocation, isPending: isCreating } = useCreateTransportLocation()
  const { mutate: updateLocation, isPending: isUpdating } = useUpdateTransportLocation()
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
  } = useForm<LocationFormInput>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  const locationType = watch('location_type')

  useEffect(() => {
    if (location) reset(toFormValues(location))
  }, [location, reset])

  useEffect(() => {
    if (!locationTypeUsesClient(locationType)) {
      setValue('client_id', null)
    }
  }, [locationType, setValue])

  const onSubmit = (data: LocationFormInput) => {
    const payload = toPayload(data, isEdit)
    const onError = (error: unknown) => {
      const validationErrors = getValidationErrors(error)
      if (validationErrors) applyServerValidationErrors(validationErrors, setError)
    }

    if (isEdit) {
      updateLocation(
        { id: locationId, data: payload },
        { onSuccess: () => navigate('/transport/locations'), onError }
      )
    } else {
      createLocation(payload, {
        onSuccess: () => navigate('/transport/locations'),
        onError,
      })
    }
  }

  if (isEdit && isLoadingLocation) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingLocation && !location) {
    return <div className="p-8 text-center text-slate-500">الموقع غير موجود</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/locations" className="hover:text-navy-700 transition-colors">
              المواقع
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? 'تعديل' : 'إضافة'}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${location?.name_ar}` : 'إضافة موقع'}
          </h1>
        </div>
        <Link to="/transport/locations">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<MapPin className="h-5 w-5" />} title="المعلومات الأساسية">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                رمز الموقع <span className="text-red-500">*</span>
              </Label>
              <Input {...register('location_code')} dir="ltr" />
              {errors.location_code && (
                <p className="text-sm text-red-500">{errors.location_code.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                نوع الموقع <span className="text-red-500">*</span>
              </Label>
              <select
                {...register('location_type', { valueAsNumber: true })}
                className={selectClassName}
              >
                {TRANSPORT_LOCATION_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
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
            <div className="space-y-2 md:col-span-2">
              <Label>
                العميل
                {locationTypeUsesClient(locationType) && (
                  <span className="text-red-500"> *</span>
                )}
              </Label>
              <Controller
                name="client_id"
                control={control}
                render={({ field }) => (
                  <ClientSelect value={field.value} onChange={field.onChange} />
                )}
              />
              {errors.client_id && (
                <p className="text-sm text-red-500">{errors.client_id.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                المدينة <span className="text-red-500">*</span>
              </Label>
              <Input {...register('city')} />
              {errors.city && <p className="text-sm text-red-500">{errors.city.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>الحي</Label>
              <Input {...register('district')} />
            </div>
            <div className="space-y-2">
              <Label>خط العرض</Label>
              <Input type="number" step="any" {...register('latitude', { valueAsNumber: true })} dir="ltr" />
              {errors.latitude && <p className="text-sm text-red-500">{errors.latitude.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>خط الطول</Label>
              <Input type="number" step="any" {...register('longitude', { valueAsNumber: true })} dir="ltr" />
              {errors.longitude && (
                <p className="text-sm text-red-500">{errors.longitude.message}</p>
              )}
            </div>
            <div className="space-y-2 flex items-center gap-2 md:col-span-2">
              <input type="checkbox" {...register('requires_appointment')} id="requires_appointment" />
              <Label htmlFor="requires_appointment">يتطلب موعداً مسبقاً</Label>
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
              <Input {...register('contact_name')} />
            </div>
            <div className="space-y-2">
              <Label>هاتف التواصل</Label>
              <Input {...register('contact_phone')} dir="ltr" />
            </div>
          </div>
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/transport/locations">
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
