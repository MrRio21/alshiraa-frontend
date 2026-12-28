import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { t } from '@/i18n/t'
import type { YardEntryFormInput } from '../../schemas/yardEntry.schema'
import { PRICING_BASIS_OPTIONS, STORAGE_TYPE_OPTIONS } from '../../types/yardEntry.type'
import { toNullableNumber } from '../../utils/entryForm'
import { Field } from './Field'

const selectClassName = 'input w-full'

/** Storage priced by the yard's rates instead of an agreed period. */
export function TariffFields({
  register,
  errors,
}: {
  register: UseFormRegister<YardEntryFormInput>
  errors: FieldErrors<YardEntryFormInput>
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label={t('الخروج المتوقع')} error={errors.expected_exit_at?.message}>
        <Input type="datetime-local" {...register('expected_exit_at')} dir="ltr" />
      </Field>
      <Field label={t('أيام مجانية')} error={errors.free_days?.message}>
        <Input type="number" min={0} {...register('free_days', { setValueAs: (v) => Number(v) || 0 })} />
      </Field>
      <Field label={t('فترة السماح (ساعات)')} error={errors.grace_period_hours?.message}>
        <Input type="number" min={0} {...register('grace_period_hours', toNullableNumber)} />
      </Field>
      <Field label={t('نوع التخزين')}>
        <select {...register('storage_type', toNullableNumber)} className={selectClassName}>
          {STORAGE_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.label)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('أساس التسعير')}>
        <select {...register('pricing_basis', toNullableNumber)} className={selectClassName}>
          {PRICING_BASIS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.label)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('السعر')} error={errors.price?.message}>
        <Input type="number" min={0} step="0.01" {...register('price', toNullableNumber)} />
      </Field>
    </div>
  )
}
