import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Users, IdCard } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import {
  useTransportDriver,
  useCreateTransportDriver,
  useUpdateTransportDriver,
} from '../../hooks/useTransportDrivers'
import { driverFormSchema, type DriverFormInput } from '../../schemas/driver.schema'
import type { TransportDriver } from '../../types/transportDriver.types'
import {
  TransportDriverStatus,
  TransportDriverType,
} from '../../types/transportDriver.types'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import {
  driverRequiresCarrier,
  TRANSPORT_DRIVER_TYPE_OPTIONS,
  TRANSPORT_DRIVER_STATUS_OPTIONS,
} from '../../utils/transportEnums'
import { FormSectionCard } from '../shared/FormSectionCard'
import { selectClassName } from '../shared/formUtils'
import { CarrierSelect } from '../shared/CarrierSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const CREATE_DEFAULTS: DriverFormInput = {
  carrier_id: null,
  driver_code: '',
  name_ar: '',
  name_en: '',
  phone: '',
  identity_number: '',
  identity_expiry_date: '',
  nationality: '',
  license_number: '',
  license_expiry_date: '',
  driver_type: TransportDriverType.Company,
  status: TransportDriverStatus.Available,
}

function toFormValues(driver: TransportDriver): DriverFormInput {
  return {
    carrier_id: driver.carrier_id,
    driver_code: driver.driver_code,
    name_ar: driver.name_ar,
    name_en: driver.name_en ?? '',
    phone: driver.phone ?? '',
    identity_number: driver.identity_number ?? '',
    identity_expiry_date: driver.identity_expiry_date ?? '',
    nationality: driver.nationality ?? '',
    license_number: driver.license_number ?? '',
    license_expiry_date: driver.license_expiry_date,
    driver_type: driver.driver_type,
    status: driver.status,
  }
}

function toPayload(data: DriverFormInput, includeStatus: boolean) {
  const requiresCarrier = driverRequiresCarrier(data.driver_type)
  return {
    driver_code: data.driver_code,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    phone: data.phone || null,
    identity_number: data.identity_number || null,
    identity_expiry_date: data.identity_expiry_date || null,
    nationality: data.nationality || null,
    license_number: data.license_number || null,
    license_expiry_date: data.license_expiry_date,
    driver_type: data.driver_type,
    carrier_id: requiresCarrier ? (data.carrier_id ?? null) : null,
    ...(includeStatus && data.status !== undefined ? { status: data.status } : {}),
  }
}

export function DriverFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const driverId = id ? parseInt(id, 10) : 0

  const { data: driver, isLoading: isLoadingDriver } = useTransportDriver(isEdit ? driverId : undefined)
  const { mutate: createDriver, isPending: isCreating } = useCreateTransportDriver()
  const { mutate: updateDriver, isPending: isUpdating } = useUpdateTransportDriver()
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
  } = useForm<DriverFormInput>({
    resolver: zodResolver(driverFormSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  const driverType = watch('driver_type')

  useEffect(() => {
    if (driver) reset(toFormValues(driver))
  }, [driver, reset])

  useEffect(() => {
    if (!driverRequiresCarrier(driverType)) {
      setValue('carrier_id', null)
    }
  }, [driverType, setValue])

  const onSubmit = (data: DriverFormInput) => {
    const payload = toPayload(data, isEdit)
    const onError = (error: unknown) => {
      const validationErrors = getValidationErrors(error)
      if (validationErrors) applyServerValidationErrors(validationErrors, setError)
    }

    if (isEdit) {
      updateDriver(
        { id: driverId, data: payload },
        { onSuccess: () => navigate('/transport/drivers'), onError }
      )
    } else {
      createDriver(payload, {
        onSuccess: () => navigate('/transport/drivers'),
        onError,
      })
    }
  }

  if (isEdit && isLoadingDriver) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingDriver && !driver) {
    return <div className="p-8 text-center text-slate-500">السائق غير موجود</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/drivers" className="hover:text-navy-700 transition-colors">
              السائقون
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? 'تعديل' : 'إضافة'}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${driver?.name_ar}` : 'إضافة سائق'}
          </h1>
        </div>
        <Link to="/transport/drivers">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<Users className="h-5 w-5" />} title="المعلومات الأساسية">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                رمز السائق <span className="text-red-500">*</span>
              </Label>
              <Input {...register('driver_code')} dir="ltr" />
              {errors.driver_code && (
                <p className="text-sm text-red-500">{errors.driver_code.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                نوع السائق <span className="text-red-500">*</span>
              </Label>
              <select
                {...register('driver_type', { valueAsNumber: true })}
                className={selectClassName}
              >
                {TRANSPORT_DRIVER_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            {driverRequiresCarrier(driverType) && (
              <div className="space-y-2 md:col-span-2">
                <Label>
                  شركة النقل <span className="text-red-500">*</span>
                </Label>
                <Controller
                  name="carrier_id"
                  control={control}
                  render={({ field }) => (
                    <CarrierSelect
                      value={field.value}
                      onChange={field.onChange}
                      required
                      activeOnly
                    />
                  )}
                />
                {errors.carrier_id && (
                  <p className="text-sm text-red-500">{errors.carrier_id.message}</p>
                )}
              </div>
            )}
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
            <div className="space-y-2">
              <Label>الهاتف</Label>
              <Input {...register('phone')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>الجنسية</Label>
              <Input {...register('nationality')} />
            </div>
            {isEdit && (
              <div className="space-y-2">
                <Label>الحالة</Label>
                <select
                  {...register('status', { valueAsNumber: true })}
                  className={selectClassName}
                >
                  {TRANSPORT_DRIVER_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<IdCard className="h-5 w-5" />} title="الهوية والرخصة">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>رقم الهوية</Label>
              <Input {...register('identity_number')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>تاريخ انتهاء الهوية</Label>
              <Input {...register('identity_expiry_date')} type="date" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>رقم الرخصة</Label>
              <Input {...register('license_number')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>
                تاريخ انتهاء الرخصة <span className="text-red-500">*</span>
              </Label>
              <Input {...register('license_expiry_date')} type="date" dir="ltr" />
              {errors.license_expiry_date && (
                <p className="text-sm text-red-500">{errors.license_expiry_date.message}</p>
              )}
            </div>
          </div>
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/transport/drivers">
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
