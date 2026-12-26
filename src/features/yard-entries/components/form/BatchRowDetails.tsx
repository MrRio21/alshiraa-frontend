import { Input } from '@/components/ui/input'
import { NumberInput } from '@/components/ui/number-input'
import { t } from '@/i18n/t'
import { CONDITION_STATUS_OPTIONS } from '../../types/yardEntry.type'
import type { RowDetails } from '../../utils/batchRow'
import { Field } from './Field'

/** What differs from one entry of a batch to the next, beside its number, place and price. */
export function BatchRowDetails({
  id,
  isParcels,
  details,
  errors,
  onChange,
}: {
  id: string
  isParcels: boolean
  details: RowDetails
  errors?: Record<string, string>
  onChange: (patch: Partial<RowDetails>) => void
}) {
  const text = (field: 'item_description' | 'seal_number' | 'inspection_notes', label: string, dir?: 'ltr') => (
    <Field label={label} htmlFor={`${id}-${field}`} error={errors?.[field]}>
      <Input id={`${id}-${field}`} dir={dir} value={details[field]} onChange={(e) => onChange({ [field]: e.target.value })} />
    </Field>
  )
  const number = (field: 'weight_kg' | 'volume_cbm' | 'packages_count', label: string) => (
    <Field label={label} htmlFor={`${id}-${field}`} error={errors?.[field]}>
      <NumberInput
        id={`${id}-${field}`}
        value={details[field]}
        allowDecimal={field !== 'packages_count'}
        onValueChange={(value) => onChange({ [field]: value })}
      />
    </Field>
  )

  return (
    <div className="grid grid-cols-1 gap-4 whitespace-normal sm:grid-cols-2 lg:grid-cols-4">
      {!isParcels && text('item_description', t('وصف الحمولة'))}
      {number('weight_kg', t('الوزن (كجم)'))}
      {isParcels && (
        <>
          {number('volume_cbm', t('الحجم (م³)'))}
          {number('packages_count', t('عدد الطرود'))}
          {text('seal_number', t('رقم الختم'), 'ltr')}
        </>
      )}
      <Field label={t('حالة المعاينة')} htmlFor={`${id}-condition`} error={errors?.condition_status}>
        <select
          id={`${id}-condition`}
          className="input w-full"
          value={details.condition_status}
          onChange={(e) => onChange({ condition_status: e.target.value })}
        >
          <option value="">{t('حسب البيانات المشتركة')}</option>
          {CONDITION_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.label)}
            </option>
          ))}
        </select>
      </Field>
      {text('inspection_notes', t('ملاحظات المعاينة'))}
    </div>
  )
}
