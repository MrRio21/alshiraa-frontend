import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { useAuthStore } from '@/store/authStore'
import { Input } from '@/components/ui/input'
import { t } from '@/i18n/t'
import type { YardEntryFormInput } from '../../schemas/yardEntry.schema'
import { PRICING_BASIS_OPTIONS, STORAGE_TYPE_OPTIONS, type YardEntry } from '../../types/yardEntry.type'
import { toNullableNumber } from '../../utils/entryForm'
import { Field } from './Field'

const selectClassName = 'input w-full'

/** Storage priced by the yard's rates instead of an agreed period. Free storage and free time are given by who may set special prices. */
export function TariffFields({
  register,
  errors,
  saved,
}: {
  register: UseFormRegister<YardEntryFormInput>
  errors: FieldErrors<YardEntryFormInput>
  /** The entry being edited keeps what it was given. */
  saved?: Pick<YardEntry, 'free_days' | 'grace_period_hours' | 'storage_type'>
}) {
  const maySetSpecial = useAuthStore((state) => state.hasPermission('yard-entries.special-price'))
  const storageTypes = STORAGE_TYPE_OPTIONS.filter((option) => maySetSpecial || option.value !== 1 || saved?.storage_type === 1)

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label={t('الخروج المتوقع')} error={errors.expected_exit_at?.message}>
        <Input type="datetime-local" {...register('expected_exit_at')} dir="ltr" />
      </Field>
      {(maySetSpecial || Boolean(saved?.free_days)) && (
        <Field label={t('أيام مجانية')} error={errors.free_days?.message}>
          <Input type="number" min={0} readOnly={!maySetSpecial} {...register('free_days', { setValueAs: (v) => Number(v) || 0 })} />
        </Field>
      )}
      {(maySetSpecial || Boolean(saved?.grace_period_hours)) && (
        <Field label={t('فترة السماح (ساعات)')} error={errors.grace_period_hours?.message}>
          <Input type="number" min={0} readOnly={!maySetSpecial} {...register('grace_period_hours', toNullableNumber)} />
        </Field>
      )}
      <Field label={t('نوع التخزين')} error={errors.storage_type?.message}>
        <select {...register('storage_type', toNullableNumber)} className={selectClassName}>
          {storageTypes.map((option) => (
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
