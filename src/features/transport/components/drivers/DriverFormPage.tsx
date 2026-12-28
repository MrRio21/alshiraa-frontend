import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Users, Info } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import {
  useTransportDriver,
  useCreateTransportDriver,
  useUpdateTransportDriver,
} from '../../hooks/useTransportDrivers'
import { useCanEditDriverCode } from '../../hooks/useCanEditDriverCode'
import { driverFormSchema, type DriverFormInput } from '../../schemas/driver.schema'
import type { CreateTransportDriverInput, TransportDriver } from '../../types/transportDriver.types'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import {
  driverRequiresCarrier,
  TRANSPORT_DRIVER_TYPE_OPTIONS,
} from '../../utils/transportEnums'
import { DriverPapersSections } from './DriverPapersSections'
import { toPaperFormValues, toPaperPayload, toPermitFormValues, toPermitPayload } from '../../utils/paperForm'
import { selectClassName } from '../shared/formUtils'
import { CarrierSelect } from '../shared/CarrierSelect'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

/** The fields of the المعلومات الأساسية card: an error in any opens it. */
const BASIC_FIELDS = [
  'driver_code',
  'driver_type',
  'name_ar',
  'name_en',
  'phone',
  'is_active',
  'identity_number',
  'carrier_id',
] as const satisfies readonly (keyof DriverFormInput)[]

/** Visually locked select (disabled would drop the value from react-hook-form submit data). */
const LOCKED_SELECT = 'pointer-events-none bg-slate-50 text-slate-500'

const CREATE_DEFAULTS: DriverFormInput = {
  carrier_id: null,
  driver_code: '',
  name_ar: '',
  name_en: '',
  phone: '',
  identity_number: '',
  license_number: '',
  license_expiry_date: '',
  license_file: null,
  driver_card_number: '',
  driver_card_issue_date: '',
  driver_card_expiry_date: '',
  driver_card_file: null,
  port_permits: [],
  extra_papers: [],
  // Company drivers are HR employees and are added from HR → Drivers.
  driver_type: 'external',
  is_active: true,
}

function toFormValues(driver: TransportDriver): DriverFormInput {
  return {
    carrier_id: driver.carrier_id,
    driver_code: driver.driver_code,
    name_ar: driver.name_ar,
    name_en: driver.name_en ?? '',
    phone: driver.phone ?? '',
    identity_number: driver.identity_number ?? '',
    license_number: driver.license_number ?? '',
    license_expiry_date: driver.license_expiry_date ?? '',
    license_file: null,
    driver_card_number: driver.driver_card_number ?? '',
    driver_card_issue_date: driver.driver_card_issue_date ?? '',
    driver_card_expiry_date: driver.driver_card_expiry_date ?? '',
    driver_card_file: null,
    port_permits: (driver.port_permits ?? []).map(toPermitFormValues),
    extra_papers: (driver.extra_papers ?? []).map(toPaperFormValues),
    driver_type: driver.driver_type,
    is_active: driver.is_active,
  }
}

/** Licence, operating card and port permits: completed here for every driver. */
function papersPayload(data: DriverFormInput) {
  return {
    driver_code: data.driver_code,
    license_number: data.license_number || null,
    license_expiry_date: data.license_expiry_date || null,
    driver_card_number: data.driver_card_number || null,
    driver_card_issue_date: data.driver_card_issue_date || null,
    driver_card_expiry_date: data.driver_card_expiry_date || null,
    port_permits: data.port_permits.map(toPermitPayload),
    // The full list: a saved card the user deleted is left out, so the API deletes it.
    extra_papers: data.extra_papers.map(toPaperPayload),
    // Copies are sent only when a new one is picked; otherwise the stored one stays.
    ...(data.license_file ? { license_file: data.license_file } : {}),
    ...(data.driver_card_file ? { driver_card_file: data.driver_card_file } : {}),
  }
}

function toPayload(data: DriverFormInput, managedByHr: boolean) {
  // Personal data, type and status of a company driver belong to the HR employee record.
  if (managedByHr) return papersPayload(data)
  const requiresCarrier = driverRequiresCarrier(data.driver_type)
  return {
    ...papersPayload(data),
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    phone: data.phone || null,
    identity_number: data.identity_number || null,
    driver_type: data.driver_type,
    carrier_id: requiresCarrier ? (data.carrier_id ?? null) : null,
    is_active: data.is_active,
  }
}

export function DriverFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const driverId = id ? parseInt(id, 10) : 0
  // A new driver gets its code here; changing it later is for developers / super-admins only.
  const canEditCode = useCanEditDriverCode()
  const codeLocked = isEdit && !canEditCode

  const { data: driver, isLoading: isLoadingDriver } = useTransportDriver(
    isEdit ? driverId : undefined
  )
  const { mutate: createDriver, isPending: isCreating } = useCreateTransportDriver()
  const { mutate: updateDriver, isPending: isUpdating } = useUpdateTransportDriver()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setError,
    formState: { errors, submitCount },
  } = useForm<DriverFormInput>({
    resolver: zodResolver(driverFormSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  const driverType = watch('driver_type')
  const driverCode = watch('driver_code')
  const needsCarrier = driverRequiresCarrier(driverType)
  const managedByHr = isEdit && Boolean(driver?.is_managed_by_hr)
  // New company drivers are created from HR; existing (legacy) company drivers keep their type.
  const typeOptions = TRANSPORT_DRIVER_TYPE_OPTIONS.filter(
    (o) => o.value === 'external' || (isEdit && driver?.driver_type === 'company')
  )

  useEffect(() => {
    if (driver) reset(toFormValues(driver))
  }, [driver, reset])

  const onSubmit = (data: DriverFormInput) => {
    const payload = toPayload(data, managedByHr)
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
      // Create is never HR-managed, so the payload is the full driver shape.
      createDriver(payload as CreateTransportDriverInput, {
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
    return <div className="p-8 text-center text-slate-500">{t('السائق غير موجود')}</div>
  }

  const basicFields = (
    <>
        <div className="space-y-2">
          <Label>
            
            {t('رمز السائق')} <span className="text-red-500">*</span>
          </Label>
          <Input
            {...register('driver_code')}
            dir="ltr"
            readOnly={codeLocked}
            className={cn(codeLocked && 'bg-slate-50 text-slate-500')}
            title={codeLocked ? t('رمز السائق لا يُعدّل إلا من الديفيلوبر أو السوبر أدمن') : undefined}
          />
          {errors.driver_code && (
            <p className="text-sm text-red-500">{errors.driver_code.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label>
            
            {t('نوع السائق')} <span className="text-red-500">*</span>
          </Label>
          <select {...register('driver_type')} className={cn(selectClassName, managedByHr && LOCKED_SELECT)} aria-disabled={managedByHr} tabIndex={managedByHr ? -1 : undefined}>
            {typeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.label)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label>
            
            {t('الاسم بالعربية')} <span className="text-red-500">*</span>
          </Label>
          <Input {...register('name_ar')} readOnly={managedByHr} className={managedByHr ? 'bg-slate-50 text-slate-500' : undefined} />
          {errors.name_ar && <p className="text-sm text-red-500">{errors.name_ar.message}</p>}
        </div>
        <div className="space-y-2">
          <Label>{t('الاسم بالإنجليزية')}</Label>
          <Input {...register('name_en')} dir="ltr" readOnly={managedByHr} className={managedByHr ? 'bg-slate-50 text-slate-500' : undefined} />
        </div>
        <div className="space-y-2">
          <Label>{t('الهاتف')}</Label>
          <Input {...register('phone')} dir="ltr" readOnly={managedByHr} className={managedByHr ? 'bg-slate-50 text-slate-500' : undefined} />
        </div>
        <div className="space-y-2">
          <Label>{t('الحالة')}</Label>
          <Controller
            name="is_active"
            control={control}
            render={({ field }) => (
              <select
                className={cn(selectClassName, managedByHr && LOCKED_SELECT)}
                value={field.value ? 'true' : 'false'}
                aria-disabled={managedByHr}
                tabIndex={managedByHr ? -1 : undefined}
                onChange={(event) => field.onChange(event.target.value === 'true')}
              >
                <option value="true">{t('نشط')}</option>
                <option value="false">{t('غير نشط')}</option>
              </select>
            )}
          />
        </div>
        <div className="space-y-2">
          <Label>{t('رقم الهوية')}</Label>
          <Input {...register('identity_number')} dir="ltr" readOnly={managedByHr} className={managedByHr ? 'bg-slate-50 text-slate-500' : undefined} />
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
    </>
  )

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/drivers" className="hover:text-navy-700 transition-colors">
              
              {t('السائقون')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${driver?.name_ar}` : t('إضافة سائق')}
          </h1>
        </div>
        <Link to="/transport/drivers">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      {managedByHr ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-100 bg-navy-50/60 px-4 py-3 text-sm text-navy-800">
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0" />
            {t('هذا السائق موظف في الشركة؛ الاسم والجوال والإقامة والحالة تُعدّل من الموارد البشرية، والرخصة وكارت التشغيل وتصاريح الموانئ تُكمَّل هنا.')}
          </span>
          <Can permission="employees.update">
            <Link to={`/hr/employees/${driver?.employee_id}/edit`} className="font-semibold underline underline-offset-2">
              {t('فتح ملف السائق في الموارد البشرية')}
            </Link>
          </Can>
        </div>
      ) : !isEdit ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-100 bg-navy-50/60 px-4 py-3 text-sm text-navy-800">
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0" />
            {t('هنا تُضاف سائقين الموردين (الخارجيين) فقط. سائق الشركة موظف ويُضاف من الموارد البشرية ← الموظفين بصفة «سائق».')}
          </span>
          <Can permission="employees.store">
            <Link to="/hr/employees/create" className="font-semibold underline underline-offset-2">
              {t('إضافة سائق شركة')}
            </Link>
          </Can>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <DriverPapersSections
          leadingCards={[
            {
              key: 'basic',
              icon: <Users className="h-5 w-5" />,
              title: t('المعلومات الأساسية'),
              summary: driverCode || undefined,
              hasError: BASIC_FIELDS.some((name) => !!errors[name]),
              content: basicFields,
            },
          ]}
          register={register}
          control={control}
          errors={errors}
          submitCount={submitCount}
          driver={driver}
        />

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/transport/drivers">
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
