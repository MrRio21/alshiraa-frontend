import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { JobTitleSelect } from './JobTitleSelect'
import { EMPLOYEE_STATUS_OPTIONS } from '../utils/hrEnums'
import { t } from '@/i18n/t'
import type { EmployeeFormFields } from '../utils/employeeForm'

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-sm text-red-500">{message}</p> : null
}

function Required() {
  return <span className="text-red-500">*</span>
}

interface Props<T extends EmployeeFormFields> {
  register: UseFormRegister<T>
  control: Control<T>
  errors: FieldErrors<T>
  isEdit: boolean
  showJobTitle?: boolean
  /** Hide «سائق»: an existing employee can't be turned into a driver from here. */
  excludeDriverTitle?: boolean
  showSalary?: boolean
  salaryRequired?: boolean
}

export function EmployeeFieldsSection<T extends EmployeeFormFields>({
  register: registerProp,
  control: controlProp,
  errors: errorsProp,
  isEdit,
  showJobTitle = true,
  excludeDriverTitle = false,
  showSalary = true,
  // Every employee is paid a salary (drivers handle theirs by compensation type).
  salaryRequired = true,
}: Props<T>) {
  // The section only touches the shared employee fields, so narrow to the base shape.
  const register = registerProp as unknown as UseFormRegister<EmployeeFormFields>
  const control = controlProp as unknown as Control<EmployeeFormFields>
  const errors = errorsProp as FieldErrors<EmployeeFormFields>
  const required = { required: t('هذا الحقل مطلوب') }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label>
          {t('الاسم بالعربية')} <Required />
        </Label>
        <Input {...register('name_ar', required)} />
        <FieldError message={errors.name_ar?.message} />
      </div>
      <div className="space-y-2">
        <Label>{t('الاسم بالإنجليزية')}</Label>
        <Input {...register('name_en')} dir="ltr" />
      </div>
      <div className="space-y-2">
        <Label>{t('الرقم الوظيفي')}</Label>
        <Input {...register('employee_number')} dir="ltr" placeholder={isEdit ? '' : t('يتولد تلقائياً')} />
        <FieldError message={errors.employee_number?.message} />
      </div>
      <div className="space-y-2">
        <Label>
          {t('الجوال')} <Required />
        </Label>
        <Input {...register('phone', required)} dir="ltr" />
        <FieldError message={errors.phone?.message} />
      </div>
      {showJobTitle && (
        <div className="space-y-2">
          <Label>
            {t('الصفة الوظيفية')} <Required />
          </Label>
          <Controller
            name="job_title_id"
            control={control}
            rules={{ required: t('هذا الحقل مطلوب') }}
            render={({ field }) => <JobTitleSelect value={field.value} onChange={field.onChange} excludeDriver={excludeDriverTitle} />}
          />
          <FieldError message={errors.job_title_id?.message} />
        </div>
      )}
      <div className="space-y-2">
        <Label>
          {t('تاريخ التوظيف')} <Required />
        </Label>
        <Input type="date" {...register('hire_date', required)} />
        <FieldError message={errors.hire_date?.message} />
      </div>
      <div className="space-y-2">
        <Label>{t('الجنسية')}</Label>
        <Input {...register('nationality')} />
      </div>
      <div className="space-y-2">
        <Label>
          {t('رقم الإقامة')} <Required />
        </Label>
        <Input {...register('iqama_number', required)} dir="ltr" />
        <FieldError message={errors.iqama_number?.message} />
      </div>
      <div className="space-y-2">
        <Label>
          {t('تاريخ انتهاء الإقامة')} <Required />
        </Label>
        <Input type="date" {...register('iqama_expiry_date', required)} />
        <FieldError message={errors.iqama_expiry_date?.message} />
      </div>
      {showSalary && (
        <div className="space-y-2">
          <Label>
            {t('الراتب الأساسي (ريال)')} {salaryRequired && <Required />}
          </Label>
          <Input
            type="number"
            step="0.01"
            min="0"
            {...register(
              'basic_salary',
              salaryRequired
                ? {
                    validate: (value) =>
                      (value !== '' && Number(value) > 0) || t('يجب إدخال الراتب الأساسي للموظف'),
                  }
                : undefined
            )}
            dir="ltr"
          />
          <FieldError message={errors.basic_salary?.message} />
        </div>
      )}
      {isEdit && (
        <div className="space-y-2">
          <Label>{t('الحالة')}</Label>
          <select {...register('status')} className="input w-full">
            {EMPLOYEE_STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.label)}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="space-y-2 md:col-span-2">
        <Label>{t('ملاحظات')}</Label>
        <textarea {...register('notes')} className="input w-full min-h-[72px]" />
      </div>
    </div>
  )
}
