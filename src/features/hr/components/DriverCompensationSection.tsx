import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { Wallet } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { compensationNeedsSalary, DRIVER_COMPENSATION_OPTIONS } from '../utils/hrEnums'
import type { DriverCompensationType } from '../types/hr.types'
import { t } from '@/i18n/t'

export interface DriverCompensationFields {
  compensation_type: DriverCompensationType | ''
  basic_salary: string
}

interface Props<T extends DriverCompensationFields> {
  register: UseFormRegister<T>
  errors: FieldErrors<T>
  compensation: DriverCompensationType | ''
}

/** «طريقة الحساب والراتب»: shared by the HR driver form and the employee form when the title is driver. */
export function DriverCompensationSection<T extends DriverCompensationFields>({ register: registerProp, errors: errorsProp, compensation }: Props<T>) {
  const register = registerProp as unknown as UseFormRegister<DriverCompensationFields>
  const errors = errorsProp as FieldErrors<DriverCompensationFields>

  return (
    <FormSectionCard icon={<Wallet className="h-5 w-5" />} title={t('طريقة الحساب والراتب')}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>
            {t('طريقة الحساب')} <span className="text-red-500">*</span>
          </Label>
          <select {...register('compensation_type', { required: t('هذا الحقل مطلوب') })} className="input w-full">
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
  )
}
