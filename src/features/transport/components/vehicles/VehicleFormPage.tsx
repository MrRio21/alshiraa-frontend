import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Truck, IdCard } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import {
  useTransportVehicle,
  useCreateTransportVehicle,
  useUpdateTransportVehicle,
} from '../../hooks/useTransportVehicles'
import {
  vehicleFormSchema,
  type VehicleFormInput,
  type VehicleFormValues,
} from '../../schemas/vehicle.schema'
import type { TransportVehicle } from '../../types/transportVehicle.types'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import {
  vehicleRequiresCarrier,
  TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS,
} from '../../utils/transportEnums'
import { selectClassName, nullableNumber } from '../shared/formUtils'
import { CarrierSelect } from '../shared/CarrierSelect'
import { TransportDriverSelect } from '../shared/TransportDriverSelect'
import { toPaperFormValues, toPaperPayload, toPermitFormValues, toPermitPayload } from '../../utils/paperForm'
import { VehiclePapersSections } from './VehiclePapersSections'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'

const CREATE_DEFAULTS: VehicleFormInput = {
  carrier_id: null,
  default_driver_id: null,
  plate_number: '',
  plate_type: '',
  vehicle_type: '',
  ownership_type: 'company',
  make: '',
  model: '',
  model_year: null,
  capacity_weight_kg: null,
  color: '',
  chassis_number: '',
  registration_number: '',
  owner_name: '',
  owner_id_number: '',
  registered_user_name: '',
  registered_user_id_number: '',
  registration_type: '',
  passenger_capacity: null,
  registration_expiry_date: '',
  registration_file: null,
  insurance_policy_number: '',
  insurance_expiry_date: '',
  insurance_file: null,
  operating_card_number: '',
  operating_card_expiry_date: '',
  operating_card_file: null,
  port_permits: [],
  extra_papers: [],
  is_active: true,
}

/** The fields of the بيانات المركبة card: an error in any opens it. */
const VEHICLE_FIELDS = [
  'ownership_type',
  'plate_number',
  'plate_type',
  'vehicle_type',
  'is_active',
  'make',
  'model',
  'model_year',
  'capacity_weight_kg',
  'carrier_id',
  'default_driver_id',
] as const satisfies readonly (keyof VehicleFormInput)[]

/** Registration-card (istimara) text fields, in the order they appear on the card. */
const REGISTRATION_TEXT_FIELDS = [
  { name: 'owner_name', label: 'المالك' },
  { name: 'owner_id_number', label: 'هوية المالك', ltr: true },
  { name: 'registered_user_name', label: 'المستخدم' },
  { name: 'registered_user_id_number', label: 'هوية المستخدم', ltr: true },
  { name: 'chassis_number', label: 'رقم الهيكل', ltr: true },
  { name: 'registration_type', label: 'نوع التسجيل', placeholder: 'نقل عام / خاص / ...' },
  { name: 'color', label: 'اللون' },
] as const satisfies readonly {
  name: keyof VehicleFormInput
  label: string
  ltr?: boolean
  placeholder?: string
}[]

type RegistrationTextField = (typeof REGISTRATION_TEXT_FIELDS)[number]['name']

/** The fields of the بيانات الاستمارة card: an error in any opens it. */
const REGISTRATION_FIELDS: readonly (keyof VehicleFormInput)[] = [
  ...REGISTRATION_TEXT_FIELDS.map(({ name }) => name),
  'passenger_capacity',
]

function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function toFormValues(vehicle: TransportVehicle): VehicleFormInput {
  return {
    carrier_id: vehicle.carrier_id,
    default_driver_id: vehicle.default_driver_id ?? null,
    plate_number: vehicle.plate_number ?? '',
    plate_type: vehicle.plate_type ?? '',
    vehicle_type: vehicle.vehicle_type ?? '',
    ownership_type: vehicle.ownership_type,
    make: vehicle.make ?? '',
    model: vehicle.model ?? '',
    model_year: vehicle.model_year,
    capacity_weight_kg:
      vehicle.capacity_weight_kg != null ? Number(vehicle.capacity_weight_kg) : null,
    ...(Object.fromEntries(
      REGISTRATION_TEXT_FIELDS.map(({ name }) => [name, vehicle[name] ?? '']),
    ) as Record<RegistrationTextField, string>),
    passenger_capacity: vehicle.passenger_capacity ?? null,
    registration_number: vehicle.registration_number ?? '',
    registration_expiry_date: vehicle.registration_expiry_date ?? '',
    registration_file: null,
    insurance_policy_number: vehicle.insurance_policy_number ?? '',
    insurance_expiry_date: vehicle.insurance_expiry_date ?? '',
    insurance_file: null,
    operating_card_number: vehicle.operating_card_number ?? '',
    operating_card_expiry_date: vehicle.operating_card_expiry_date ?? '',
    operating_card_file: null,
    port_permits: (vehicle.port_permits ?? []).map(toPermitFormValues),
    extra_papers: (vehicle.extra_papers ?? []).map(toPaperFormValues),
    is_active: vehicle.is_active,
  }
}

function toPayload(data: VehicleFormValues) {
  return {
    ...(Object.fromEntries(
      REGISTRATION_TEXT_FIELDS.map(({ name }) => [name, emptyToNull(data[name])]),
    ) as Record<RegistrationTextField, string | null>),
    passenger_capacity: data.passenger_capacity ?? null,
    plate_number: data.plate_number || null,
    plate_type: data.plate_type || null,
    vehicle_type: data.vehicle_type || null,
    ownership_type: data.ownership_type,
    make: data.make || null,
    model: data.model || null,
    model_year: data.model_year || null,
    capacity_weight_kg: data.capacity_weight_kg ?? null,
    carrier_id: vehicleRequiresCarrier(data.ownership_type) ? (data.carrier_id ?? null) : null,
    default_driver_id: data.default_driver_id ?? null,
    is_active: data.is_active,
    registration_number: emptyToNull(data.registration_number),
    registration_expiry_date: data.registration_expiry_date || null,
    insurance_policy_number: emptyToNull(data.insurance_policy_number),
    insurance_expiry_date: data.insurance_expiry_date || null,
    operating_card_number: emptyToNull(data.operating_card_number),
    operating_card_expiry_date: data.operating_card_expiry_date || null,
    port_permits: data.port_permits.map(toPermitPayload),
    // The full list: a saved card the user deleted is left out, so the API deletes it.
    extra_papers: data.extra_papers.map(toPaperPayload),
    // Copies are sent only when a new one is picked; otherwise the stored one stays.
    ...(data.registration_file ? { registration_file: data.registration_file } : {}),
    ...(data.insurance_file ? { insurance_file: data.insurance_file } : {}),
    ...(data.operating_card_file ? { operating_card_file: data.operating_card_file } : {}),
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
    control,
    watch,
    setError,
    formState: { errors, submitCount },
  } = useForm<VehicleFormInput, unknown, VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  const ownershipType = watch('ownership_type')
  const plateNumber = watch('plate_number')
  const chassisNumber = watch('chassis_number')
  const needsCarrier = vehicleRequiresCarrier(ownershipType)

  useEffect(() => {
    if (vehicle) reset(toFormValues(vehicle))
  }, [vehicle, reset])

  const onSubmit = (data: VehicleFormValues) => {
    const payload = toPayload(data)
    const onError = (error: unknown) => {
      const validationErrors = getValidationErrors(error)
      if (validationErrors) {
        const mapped = applyServerValidationErrors(validationErrors, setError)
        if (!mapped) {
          toast.error(getErrorMessage(error, isEdit ? t('فشل تحديث المركبة') : t('فشل إنشاء المركبة')))
        }
      }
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
    return <div className="p-8 text-center text-slate-500">{t('المركبة غير موجودة')}</div>
  }

  const vehicleFields = (
    <>
      <div className="space-y-2">
        <Label>{t('رمز المركبة')}</Label>
        <Input
          value={isEdit ? (vehicle?.vehicle_code ?? '') : ''}
          placeholder={isEdit ? '' : t('يتولد تلقائياً')}
          dir="ltr"
          disabled
          readOnly
        />
      </div>
      <div className="space-y-2">
        <Label>
          
          {t('نوع الملكية')} <span className="text-red-500">*</span>
        </Label>
        <select {...register('ownership_type')} className={selectClassName}>
          {TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {t(o.label)}
            </option>
          ))}
        </select>
        {errors.ownership_type && (
          <p className="text-sm text-red-500">{errors.ownership_type.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label>
          
          {t('رقم اللوحة')} <span className="text-red-500">*</span>
        </Label>
        <Input {...register('plate_number')} dir="ltr" />
        {errors.plate_number && (
          <p className="text-sm text-red-500">{errors.plate_number.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label>{t('نوع اللوحة')}</Label>
        <Input {...register('plate_type')} />
      </div>
      <div className="space-y-2">
        <Label>{t('نوع المركبة')}</Label>
        <Input {...register('vehicle_type')} placeholder={t('شاحنة / قاطرة / ...')} />
      </div>
      <div className="space-y-2">
        <Label>{t('الحالة')}</Label>
        <Controller
          name="is_active"
          control={control}
          render={({ field }) => (
            <select
              className={selectClassName}
              value={field.value ? 'true' : 'false'}
              onChange={(event) => field.onChange(event.target.value === 'true')}
            >
              <option value="true">{t('نشط')}</option>
              <option value="false">{t('غير نشط')}</option>
            </select>
          )}
        />
        {errors.is_active && (
          <p className="text-sm text-red-500">{errors.is_active.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label>{t('الصانع')}</Label>
        <Input {...register('make')} />
      </div>
      <div className="space-y-2">
        <Label>{t('الموديل')}</Label>
        <Input {...register('model')} />
      </div>
      <div className="space-y-2">
        <Label>{t('سنة الموديل')}</Label>
        <Input type="number" {...register('model_year', nullableNumber)} />
        {errors.model_year && (
          <p className="text-sm text-red-500">{errors.model_year.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label>{t('سعة الوزن (كجم)')}</Label>
        <Input type="number" step="0.01" {...register('capacity_weight_kg', nullableNumber)} />
        {errors.capacity_weight_kg && (
          <p className="text-sm text-red-500">{errors.capacity_weight_kg.message}</p>
        )}
      </div>
      {needsCarrier && (
        <div className="space-y-2 md:col-span-2">
          <Label>
            
            {t('شركة النقل')} <span className="text-red-500">*</span>
          </Label>
          <Controller
            name="carrier_id"
            control={control}
            render={({ field }) => (
              <CarrierSelect value={field.value} onChange={field.onChange} />
            )}
          />
          {errors.carrier_id && (
            <p className="text-sm text-red-500">{errors.carrier_id.message}</p>
          )}
        </div>
      )}
      <div className="space-y-2 md:col-span-2">
        <Label>{t('السائق الافتراضي')}</Label>
        <Controller
          name="default_driver_id"
          control={control}
          render={({ field }) => (
            <TransportDriverSelect
              value={field.value}
              onChange={field.onChange}
              placeholder={t('بدون سائق افتراضي')}
            />
          )}
        />
        {errors.default_driver_id && (
          <p className="text-sm text-red-500">{errors.default_driver_id.message}</p>
        )}
      </div>
    </>
  )

  const registrationFields = (
    <>
      {REGISTRATION_TEXT_FIELDS.map((field) => (
        <div key={field.name} className="space-y-2">
          <Label>{t(field.label)}</Label>
          <Input
            {...register(field.name)}
            dir={'ltr' in field && field.ltr ? 'ltr' : undefined}
            placeholder={'placeholder' in field ? t(field.placeholder) : undefined}
          />
          {errors[field.name] && (
            <p className="text-sm text-red-500">{errors[field.name]?.message}</p>
          )}
        </div>
      ))}
      <div className="space-y-2">
        <Label>{t('حمولة المركبة (ركاب)')}</Label>
        <Input type="number" min={0} step={1} {...register('passenger_capacity', nullableNumber)} />
        {errors.passenger_capacity && (
          <p className="text-sm text-red-500">{errors.passenger_capacity.message}</p>
        )}
      </div>
    </>
  )

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/vehicles" className="hover:text-navy-700 transition-colors">
              
              {t('المركبات')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${vehicle?.vehicle_code}` : t('إضافة مركبة')}
          </h1>
        </div>
        <Link to="/transport/vehicles">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit, () => {
          toast.error(isEdit ? t('تعذر الحفظ — تحقق من الحقول المطلوبة') : t('تعذر الإنشاء — تحقق من الحقول المطلوبة'))
        })}
        className="space-y-5"
      >
        <VehiclePapersSections
          leadingCards={[
            {
              key: 'vehicle',
              icon: <Truck className="h-5 w-5" />,
              title: t('بيانات المركبة'),
              summary: plateNumber || undefined,
              hasError: VEHICLE_FIELDS.some((name) => !!errors[name]),
              content: vehicleFields,
            },
            {
              key: 'istimara',
              icon: <IdCard className="h-5 w-5" />,
              title: t('بيانات الاستمارة'),
              summary: chassisNumber || undefined,
              hasError: REGISTRATION_FIELDS.some((name) => !!errors[name]),
              content: registrationFields,
            },
          ]}
          register={register}
          control={control}
          errors={errors}
          submitCount={submitCount}
          vehicle={vehicle}
        />

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/transport/vehicles">
            <Button type="button" variant="outline">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {isEdit ? t('حفظ التعديلات') : t('إنشاء')}
          </Button>
        </div>
      </form>
    </div>
  )
}
