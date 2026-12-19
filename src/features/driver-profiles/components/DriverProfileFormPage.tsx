import { useEffect } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Anchor, ChevronLeft, CreditCard, IdCard, Loader2, Plus, Trash2, UserRound } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PortSelect } from '@/features/ports/components/PortSelect'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { ExpiryBadge } from '@/features/transport/components/shared/TransportRegisterTable'
import { applyServerValidationErrors } from '@/features/transport/utils/applyServerValidationErrors'
import { employeeKeys } from '@/features/hr/hooks/useHr'
import { getCompensationLabel, nullIfEmpty } from '@/features/hr/utils/hrEnums'
import { EmployeeStatusPill } from '@/features/hr/components/EmployeeStatusPill'
import { useCanEditDriverCode } from '@/features/transport/hooks/useCanEditDriverCode'
import { useDriverProfile, useUpdateDriverProfile } from '../hooks/useDriverProfiles'
import type { DriverProfile, DriverProfileInput } from '../types/driverProfile.types'
import { t } from '@/i18n/t'

interface PermitRow {
  port_id: number | null
  permit_number: string
  issue_date: string
  expiry_date: string
}

interface DriverProfileFormValues {
  driver_code: string
  license_number: string
  license_type: string
  license_expiry_date: string
  driver_card_number: string
  driver_card_issue_date: string
  driver_card_expiry_date: string
  port_permits: PermitRow[]
}

const DEFAULTS: DriverProfileFormValues = {
  driver_code: '',
  license_number: '',
  license_type: '',
  license_expiry_date: '',
  driver_card_number: '',
  driver_card_issue_date: '',
  driver_card_expiry_date: '',
  port_permits: [],
}

function toFormValues(record: DriverProfile): DriverProfileFormValues {
  const d = record.driver
  return {
    driver_code: d?.driver_code ?? '',
    license_number: d?.license_number ?? '',
    license_type: d?.license_type ?? '',
    license_expiry_date: d?.license_expiry_date ?? '',
    driver_card_number: d?.driver_card_number ?? '',
    driver_card_issue_date: d?.driver_card_issue_date ?? '',
    driver_card_expiry_date: d?.driver_card_expiry_date ?? '',
    port_permits: (d?.port_permits ?? []).map((p) => ({
      port_id: p.port_id,
      permit_number: p.permit_number,
      issue_date: p.issue_date,
      expiry_date: p.expiry_date,
    })),
  }
}

function toPayload(values: DriverProfileFormValues): DriverProfileInput {
  return {
    driver_code: nullIfEmpty(values.driver_code),
    license_number: nullIfEmpty(values.license_number),
    license_type: nullIfEmpty(values.license_type),
    license_expiry_date: nullIfEmpty(values.license_expiry_date),
    driver_card_number: nullIfEmpty(values.driver_card_number),
    driver_card_issue_date: nullIfEmpty(values.driver_card_issue_date),
    driver_card_expiry_date: nullIfEmpty(values.driver_card_expiry_date),
    port_permits: values.port_permits.map((p) => ({
      port_id: p.port_id ?? 0,
      permit_number: p.permit_number,
      issue_date: p.issue_date,
      expiry_date: p.expiry_date,
    })),
  }
}

/** Administration: driver code, licence, driver card and port permits of an HR driver. */
export function DriverProfileFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const employeeId = id ? parseInt(id, 10) : 0
  // Changing the driver code is for developers / super-admins only.
  const codeLocked = !useCanEditDriverCode()

  const { data: record, isLoading } = useDriverProfile(employeeId || undefined)
  const { mutate: updateProfile, isPending } = useUpdateDriverProfile()

  const { register, handleSubmit, reset, control, watch, setError, formState: { errors } } = useForm<DriverProfileFormValues>({
    defaultValues: DEFAULTS,
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'port_permits' })
  const cardExpiry = watch('driver_card_expiry_date')
  const permits = watch('port_permits')

  useEffect(() => {
    if (record) reset(toFormValues(record))
  }, [record, reset])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!record) {
    return <div className="p-8 text-center text-slate-500">{t('السائق غير موجود')}</div>
  }

  const onSubmit = (values: DriverProfileFormValues) => {
    updateProfile(
      { id: employeeId, data: toPayload(values) },
      {
        onSuccess: () => {
          // The employee record reads the same driver row.
          void queryClient.invalidateQueries({ queryKey: employeeKeys.all })
          navigate('/driver-profiles')
        },
        onError: (error: unknown) => {
          const v = getValidationErrors(error)
          if (v) applyServerValidationErrors(v, setError)
        },
      }
    )
  }

  const permitError = (index: number, field: keyof PermitRow): string | undefined =>
    errors.port_permits?.[index]?.[field]?.message

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/driver-profiles" className="hover:text-navy-700 transition-colors">
              {t('بيانات السائقين')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تعديل')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{record.name_ar}</h1>
        </div>
        <Link to="/driver-profiles">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      <FormSectionCard icon={<UserRound className="h-5 w-5" />} title={t('السائق')}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-slate-500">{t('الرقم الوظيفي')}</p>
            <p className="font-medium text-slate-800" dir="ltr">{record.employee_number}</p>
          </div>
          <div>
            <p className="text-slate-500">{t('الجوال')}</p>
            <p className="font-medium text-slate-800" dir="ltr">{record.phone}</p>
          </div>
          <div>
            <p className="text-slate-500">{t('طريقة الحساب')}</p>
            <p className="font-medium text-slate-800">{getCompensationLabel(record.driver?.compensation_type)}</p>
          </div>
          <div>
            <p className="text-slate-500">{t('الحالة')}</p>
            <EmployeeStatusPill status={record.status} />
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">{t('البيانات الشخصية وطريقة الحساب والراتب تُعدَّل من الموارد البشرية.')}</p>
      </FormSectionCard>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<IdCard className="h-5 w-5" />} title={t('الرخصة وكارت السائق')}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>{t('رمز السائق')}</Label>
              <Input
                {...register('driver_code')}
                dir="ltr"
                readOnly={codeLocked}
                className={codeLocked ? 'bg-slate-50 text-slate-500' : undefined}
                title={codeLocked ? t('رمز السائق لا يُعدّل إلا من الديفيلوبر أو السوبر أدمن') : undefined}
              />
              {errors.driver_code && <p className="text-sm text-red-500">{errors.driver_code.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>{t('رقم الرخصة')}</Label>
              <Input {...register('license_number')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>{t('تاريخ انتهاء الرخصة')}</Label>
              <Input type="date" {...register('license_expiry_date')} />
            </div>
          </div>
          <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <CreditCard className="h-4 w-4 text-navy-700" />
                {t('كارت السائق')}
              </span>
              {cardExpiry ? <ExpiryBadge date={cardExpiry} /> : null}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>{t('رقم كارت السائق')}</Label>
                <Input {...register('driver_card_number')} dir="ltr" />
              </div>
              <div className="space-y-2">
                <Label>{t('تاريخ الإصدار')}</Label>
                <Input type="date" {...register('driver_card_issue_date')} />
              </div>
              <div className="space-y-2">
                <Label>{t('تاريخ الانتهاء')}</Label>
                <Input type="date" {...register('driver_card_expiry_date')} />
                {errors.driver_card_expiry_date && (
                  <p className="text-sm text-red-500">{errors.driver_card_expiry_date.message}</p>
                )}
              </div>
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Anchor className="h-5 w-5" />} title={t('تصاريح الموانئ')}>
          <p className="mb-4 text-sm text-slate-500">{t('كل ميناء له تصريح خاص؛ أضف صفاً لكل ميناء.')}</p>
          {fields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              {t('لا توجد تصاريح موانئ')}
            </div>
          ) : (
            <div className="space-y-3">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 p-3 md:grid-cols-[1.4fr_1fr_1fr_1fr_auto] md:items-start"
                >
                  <div className="space-y-1">
                    <Label className="text-xs">{t('الميناء')}</Label>
                    <Controller
                      name={`port_permits.${index}.port_id`}
                      control={control}
                      rules={{ required: t('هذا الحقل مطلوب') }}
                      render={({ field: f }) => <PortSelect value={f.value} onChange={f.onChange} />}
                    />
                    {permitError(index, 'port_id') && <p className="text-xs text-red-500">{permitError(index, 'port_id')}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('رقم التصريح')}</Label>
                    <Input {...register(`port_permits.${index}.permit_number`, { required: t('هذا الحقل مطلوب') })} dir="ltr" />
                    {permitError(index, 'permit_number') && (
                      <p className="text-xs text-red-500">{permitError(index, 'permit_number')}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('تاريخ الإصدار')}</Label>
                    <Input type="date" {...register(`port_permits.${index}.issue_date`, { required: t('هذا الحقل مطلوب') })} />
                    {permitError(index, 'issue_date') && <p className="text-xs text-red-500">{permitError(index, 'issue_date')}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('تاريخ الانتهاء')}</Label>
                    <Input type="date" {...register(`port_permits.${index}.expiry_date`, { required: t('هذا الحقل مطلوب') })} />
                    {permitError(index, 'expiry_date') && <p className="text-xs text-red-500">{permitError(index, 'expiry_date')}</p>}
                    {permits[index]?.expiry_date ? <ExpiryBadge date={permits[index].expiry_date} /> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="mt-5 inline-flex h-9 w-9 items-center justify-center rounded-md text-brand-steel hover:bg-red-50 hover:text-red-600"
                    title={t('حذف')}
                    aria-label={t('حذف')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => append({ port_id: null, permit_number: '', issue_date: '', expiry_date: '' })}
          >
            <Plus className="h-4 w-4" />
            {t('إضافة تصريح ميناء')}
          </Button>
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/driver-profiles">
            <Button type="button" variant="outline">
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {t('حفظ التعديلات')}
          </Button>
        </div>
      </form>
    </div>
  )
}
