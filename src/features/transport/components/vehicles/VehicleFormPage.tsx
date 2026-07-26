import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Truck, Calendar } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import {
  useTransportVehicle,
  useCreateTransportVehicle,
  useUpdateTransportVehicle,
} from '../../hooks/useTransportVehicles'
import { vehicleFormSchema, type VehicleFormInput } from '../../schemas/vehicle.schema'
import type { TransportVehicle } from '../../types/transportVehicle.types'
import {
  TransportVehicleCategory,
  TransportVehicleOwnershipType,
  TransportVehicleStatus,
} from '../../types/transportVehicle.types'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import {
  vehicleIsTrailer,
  vehicleRequiresCarrier,
  vehicleAllowsOptionalCarrier,
  TRANSPORT_VEHICLE_CATEGORY_OPTIONS,
  TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS,
  TRANSPORT_VEHICLE_STATUS_OPTIONS,
} from '../../utils/transportEnums'
import { FormSectionCard } from '../shared/FormSectionCard'
import { selectClassName, nullableNumber } from '../shared/formUtils'
import { CarrierSelect } from '../shared/CarrierSelect'
import { ParentVehicleSelect } from '../shared/ParentVehicleSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const CREATE_DEFAULTS: VehicleFormInput = {
  carrier_id: null,
  parent_vehicle_id: null,
  vehicle_code: '',
  vehicle_category: TransportVehicleCategory.Truck,
  ownership_type: TransportVehicleOwnershipType.Company,
  plate_number: '',
  plate_letters_ar: '',
  plate_letters_en: '',
  make: '',
  model: '',
  model_year: null,
  color: '',
  registration_expiry_date: '',
  insurance_expiry_date: '',
  operating_card_expiry_date: '',
  inspection_expiry_date: '',
  status: TransportVehicleStatus.Available,
}

function toFormValues(vehicle: TransportVehicle): VehicleFormInput {
  return {
    carrier_id: vehicle.carrier_id,
    parent_vehicle_id: vehicle.parent_vehicle_id,
    vehicle_code: vehicle.vehicle_code,
    vehicle_category: vehicle.vehicle_category,
    ownership_type: vehicle.ownership_type,
    plate_number: vehicle.plate_number ?? '',
    plate_letters_ar: vehicle.plate_letters_ar ?? '',
    plate_letters_en: vehicle.plate_letters_en ?? '',
    make: vehicle.make ?? '',
    model: vehicle.model ?? '',
    model_year: vehicle.model_year,
    color: vehicle.color ?? '',
    registration_expiry_date: vehicle.registration_expiry_date ?? '',
    insurance_expiry_date: vehicle.insurance_expiry_date ?? '',
    operating_card_expiry_date: vehicle.operating_card_expiry_date ?? '',
    inspection_expiry_date: vehicle.inspection_expiry_date ?? '',
    status: vehicle.status,
  }
}

function toPayload(data: VehicleFormInput, includeStatus: boolean) {
  const requiresCarrier = vehicleRequiresCarrier(data.ownership_type)
  const allowsOptionalCarrier = vehicleAllowsOptionalCarrier(data.ownership_type)
  const isTrailer = vehicleIsTrailer(data.vehicle_category)

  return {
    vehicle_code: data.vehicle_code,
    vehicle_category: data.vehicle_category,
    ownership_type: data.ownership_type,
    plate_number: data.plate_number,
    plate_letters_ar: data.plate_letters_ar || null,
    plate_letters_en: data.plate_letters_en || null,
    make: data.make || null,
    model: data.model || null,
    model_year: data.model_year ?? null,
    color: data.color || null,
    registration_expiry_date: data.registration_expiry_date || null,
    insurance_expiry_date: data.insurance_expiry_date || null,
    operating_card_expiry_date: data.operating_card_expiry_date || null,
    inspection_expiry_date: data.inspection_expiry_date || null,
    carrier_id: requiresCarrier
      ? (data.carrier_id ?? null)
      : allowsOptionalCarrier
        ? (data.carrier_id ?? null)
        : null,
    parent_vehicle_id: isTrailer ? (data.parent_vehicle_id ?? null) : null,
    ...(includeStatus && data.status !== undefined ? { status: data.status } : {}),
  }
}

export function VehicleFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const vehicleId = id ? parseInt(id, 10) : 0

  const { data: vehicle, isLoading: isLoadingVehicle } = useTransportVehicle(
    isEdit ? vehicleId : undefined
  )
  const { mutate: createVehicle, isPending: isCreating } = useCreateTransportVehicle()
  const { mutate: updateVehicle, isPending: isUpdating } = useUpdateTransportVehicle()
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
  } = useForm<VehicleFormInput>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  const ownershipType = watch('ownership_type')
  const vehicleCategory = watch('vehicle_category')

  useEffect(() => {
    if (vehicle) reset(toFormValues(vehicle))
  }, [vehicle, reset])

  useEffect(() => {
    if (!vehicleRequiresCarrier(ownershipType) && !vehicleAllowsOptionalCarrier(ownershipType)) {
      setValue('carrier_id', null)
    }
  }, [ownershipType, setValue])

  useEffect(() => {
    if (!vehicleIsTrailer(vehicleCategory)) {
      setValue('parent_vehicle_id', null)
    }
  }, [vehicleCategory, setValue])

  const showCarrierSelect =
    vehicleRequiresCarrier(ownershipType) || vehicleAllowsOptionalCarrier(ownershipType)
  const carrierRequired = vehicleRequiresCarrier(ownershipType)

  const onSubmit = (data: VehicleFormInput) => {
    const payload = toPayload(data, isEdit)
    const onError = (error: unknown) => {
      const validationErrors = getValidationErrors(error)
      if (validationErrors) applyServerValidationErrors(validationErrors, setError)
    }

    if (isEdit) {
      updateVehicle(
        { id: vehicleId, data: payload },
        { onSuccess: () => navigate('/transport/vehicles'), onError }
      )
    } else {
      createVehicle(payload, {
        onSuccess: () => navigate('/transport/vehicles'),
        onError,
      })
    }
  }

  if (isEdit && isLoadingVehicle) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingVehicle && !vehicle) {
    return <div className="p-8 text-center text-slate-500">المركبة غير موجودة</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/vehicles" className="hover:text-navy-700 transition-colors">
              المركبات
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? 'تعديل' : 'إضافة'}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${vehicle?.vehicle_code}` : 'إضافة مركبة'}
          </h1>
        </div>
        <Link to="/transport/vehicles">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<Truck className="h-5 w-5" />} title="المعلومات الأساسية">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                رمز المركبة <span className="text-red-500">*</span>
              </Label>
              <Input {...register('vehicle_code')} dir="ltr" />
              {errors.vehicle_code && (
                <p className="text-sm text-red-500">{errors.vehicle_code.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                فئة المركبة <span className="text-red-500">*</span>
              </Label>
              <select
                {...register('vehicle_category', { valueAsNumber: true })}
                className={selectClassName}
              >
                {TRANSPORT_VEHICLE_CATEGORY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>
                نوع الملكية <span className="text-red-500">*</span>
              </Label>
              <select
                {...register('ownership_type', { valueAsNumber: true })}
                className={selectClassName}
              >
                {TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            {showCarrierSelect && (
              <div className="space-y-2">
                <Label>
                  شركة النقل {carrierRequired && <span className="text-red-500">*</span>}
                </Label>
                <Controller
                  name="carrier_id"
                  control={control}
                  render={({ field }) => (
                    <CarrierSelect
                      value={field.value}
                      onChange={field.onChange}
                      required={carrierRequired}
                      activeOnly
                    />
                  )}
                />
                {errors.carrier_id && (
                  <p className="text-sm text-red-500">{errors.carrier_id.message}</p>
                )}
              </div>
            )}
            {vehicleIsTrailer(vehicleCategory) && (
              <div className="space-y-2 md:col-span-2">
                <Label>
                  المركبة الأم <span className="text-red-500">*</span>
                </Label>
                <Controller
                  name="parent_vehicle_id"
                  control={control}
                  render={({ field }) => (
                    <ParentVehicleSelect
                      value={field.value}
                      onChange={field.onChange}
                      excludeId={isEdit ? vehicleId : undefined}
                    />
                  )}
                />
                {errors.parent_vehicle_id && (
                  <p className="text-sm text-red-500">{errors.parent_vehicle_id.message}</p>
                )}
              </div>
            )}
            <div className="space-y-2">
              <Label>
                رقم اللوحة <span className="text-red-500">*</span>
              </Label>
              <Input {...register('plate_number')} dir="ltr" />
              {errors.plate_number && (
                <p className="text-sm text-red-500">{errors.plate_number.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>حروف اللوحة (عربي)</Label>
              <Input {...register('plate_letters_ar')} />
            </div>
            <div className="space-y-2">
              <Label>حروف اللوحة (إنجليزي)</Label>
              <Input {...register('plate_letters_en')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>الماركة</Label>
              <Input {...register('make')} />
            </div>
            <div className="space-y-2">
              <Label>الموديل</Label>
              <Input {...register('model')} />
            </div>
            <div className="space-y-2">
              <Label>سنة الموديل</Label>
              <Input type="number" {...register('model_year', nullableNumber)} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>اللون</Label>
              <Input {...register('color')} />
            </div>
            {isEdit && (
              <div className="space-y-2">
                <Label>الحالة</Label>
                <select
                  {...register('status', { valueAsNumber: true })}
                  className={selectClassName}
                >
                  {TRANSPORT_VEHICLE_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Calendar className="h-5 w-5" />} title="تواريخ الانتهاء">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>انتهاء التسجيل</Label>
              <Input {...register('registration_expiry_date')} type="date" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>انتهاء التأمين</Label>
              <Input {...register('insurance_expiry_date')} type="date" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>انتهاء بطاقة التشغيل</Label>
              <Input {...register('operating_card_expiry_date')} type="date" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>انتهاء الفحص</Label>
              <Input {...register('inspection_expiry_date')} type="date" dir="ltr" />
            </div>
          </div>
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/transport/vehicles">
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
