import { useEffect, useState } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Anchor, ChevronLeft, CreditCard, IdCard, Loader2, Plus, Trash2, UserRound, Wallet } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PortSelect } from '@/features/ports/components/PortSelect'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { ExpiryBadge } from '@/features/transport/components/shared/TransportRegisterTable'
import { applyServerValidationErrors } from '@/features/transport/utils/applyServerValidationErrors'
import { useCreateHrDriver, useHrDriver, useUpdateHrDriver } from '../hooks/useHr'
import { EmployeeFieldsSection } from './EmployeeFieldsSection'
import { EmployeeAccountPanel, NewEmployeeAccountSection } from './EmployeeAccountSection'
import {
  EMPTY_ACCOUNT_DRAFT,
  accountDraftToEmployeePayload,
  pickAccountErrors,
  type AccountDraft,
} from '../utils/employeeAccount'
import { EMPLOYEE_FORM_DEFAULTS, employeeFormToPayload, employeeToFormValues, type EmployeeFormFields } from '../utils/employeeForm'
import { compensationNeedsSalary, DRIVER_COMPENSATION_OPTIONS, nullIfEmpty } from '../utils/hrEnums'
import type { DriverCompensationType, HrDriver, HrDriverInput } from '../types/hr.types'
import { t } from '@/i18n/t'

interface PermitRow {
  port_id: number | null
  permit_number: string
  issue_date: string
  expiry_date: string
}

interface HrDriverFormValues extends EmployeeFormFields {
  driver_code: string
  compensation_type: DriverCompensationType | ''
  license_number: string
  license_type: string
  license_expiry_date: string
  driver_card_number: string
  driver_card_issue_date: string
  driver_card_expiry_date: string
  port_permits: PermitRow[]
}

const DEFAULTS: HrDriverFormValues = {
  ...EMPLOYEE_FORM_DEFAULTS,
  driver_code: '',
  compensation_type: '',
  license_number: '',
  license_type: '',
  license_expiry_date: '',
  driver_card_number: '',
  driver_card_issue_date: '',
  driver_card_expiry_date: '',
  port_permits: [],
}

function toFormValues(record: HrDriver): HrDriverFormValues {
  const d = record.driver
  return {
    ...employeeToFormValues(record),
    driver_code: d?.driver_code ?? '',
    compensation_type: d?.compensation_type ?? '',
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

function toPayload(values: HrDriverFormValues, isEdit: boolean): HrDriverInput {
  // The job title is always "driver" on the server.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { job_title_id: _ignored, ...employee } = employeeFormToPayload(values, isEdit)
  return {
    ...employee,
    driver_code: nullIfEmpty(values.driver_code),
    compensation_type: values.compensation_type || undefined,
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

export function HrDriverFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const employeeId = id ? parseInt(id, 10) : 0

  const { data: record, isLoading } = useHrDriver(isEdit ? employeeId : undefined)
  const { mutate: createDriver, isPending: isCreating } = useCreateHrDriver()
  const { mutate: updateDriver, isPending: isUpdating } = useUpdateHrDriver()

  const { register, handleSubmit, reset, control, watch, setError, formState: { errors } } = useForm<HrDriverFormValues>({
    defaultValues: DEFAULTS,
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'port_permits' })
  const [accountDraft, setAccountDraft] = useState<AccountDraft>(EMPTY_ACCOUNT_DRAFT)
  const [accountErrors, setAccountErrors] = useState<Record<string, string>>({})
  const compensation = watch('compensation_type')
  const cardExpiry = watch('driver_card_expiry_date')
  const permits = watch('port_permits')

  useEffect(() => {
    if (record) reset(toFormValues(record))
  }, [record, reset])

  if (isEdit && isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !record) {
    return <div className="p-8 text-center text-slate-500">{t('السائق غير موجود')}</div>
  }

  const onSubmit = (values: HrDriverFormValues) => {
    setAccountErrors({})
    const payload = toPayload(values, isEdit)
    const onError = (error: unknown) => {
      const v = getValidationErrors(error)
      if (!v) return
      setAccountErrors(pickAccountErrors(v))
      applyServerValidationErrors(v, setError)
    }
    if (isEdit) {
      updateDriver({ id: employeeId, data: payload }, { onSuccess: () => navigate('/hr/drivers'), onError })
    } else {
      createDriver(
        { ...payload, ...accountDraftToEmployeePayload(accountDraft) },
        { onSuccess: () => navigate('/hr/drivers'), onError }
      )
    }
  }

  const permitError = (index: number, field: keyof PermitRow): string | undefined =>
    errors.port_permits?.[index]?.[field]?.message

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/hr/drivers" className="hover:text-navy-700 transition-colors">
              {t('السائقين')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `${t('تعديل')}: ${record?.name_ar}` : t('إضافة سائق')}
          </h1>
        </div>
        <Link to="/hr/drivers">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<UserRound className="h-5 w-5" />} title={t('بيانات الموظف')}>
          <EmployeeFieldsSection
            register={register}
            control={control}
            errors={errors}
            isEdit={isEdit}
            showJobTitle={false}
            showSalary={false}
          />
        </FormSectionCard>

        <FormSectionCard icon={<Wallet className="h-5 w-5" />} title={t('طريقة الحساب والراتب')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                {t('طريقة الحساب')} <span className="text-red-500">*</span>
              </Label>
              <select
                {...register('compensation_type', { required: t('هذا الحقل مطلوب') })}
                className="input w-full"
              >
                <option value="">{t('— اختر —')}</option>
                {DRIVER_COMPENSATION_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {t(o.label)}
                  </option>
                ))}
              </select>
              {errors.compensation_type && <p className="text-sm text-red-500">{errors.compensation_type.message}</p>}
            </div>
            {compensationNeedsSalary(compensation) && (
              <div className="space-y-2">
                <Label>
                  {t('الراتب الأساسي (ريال)')} <span className="text-red-500">*</span>
                </Label>
                <Input type="number" step="0.01" min="0" {...register('basic_salary')} dir="ltr" />
                {errors.basic_salary && <p className="text-sm text-red-500">{errors.basic_salary.message}</p>}
              </div>
            )}
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<IdCard className="h-5 w-5" />} title={t('الرخصة وكارت السائق')}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>{t('رمز السائق')}</Label>
              <Input {...register('driver_code')} dir="ltr" placeholder={isEdit ? '' : t('= الرقم الوظيفي')} />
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

        {!isEdit && <NewEmployeeAccountSection draft={accountDraft} onChange={setAccountDraft} errors={accountErrors} />}

        <div className={isEdit ? 'flex items-center justify-end gap-3' : 'flex items-center justify-end gap-3 pb-8'}>
          <Link to="/hr/drivers">
            <Button type="button" variant="outline">
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isCreating || isUpdating} className="min-w-[150px]">
            {(isCreating || isUpdating) && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {isEdit ? t('حفظ التعديلات') : t('إنشاء')}
          </Button>
        </div>
      </form>

      {/* Outside the form: it saves on its own (Enter here must not submit the driver form). */}
      {isEdit && record && (
        <div className="pb-8">
          <EmployeeAccountPanel employee={record} />
        </div>
      )}
    </div>
  )
}
