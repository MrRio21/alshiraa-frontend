import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { ClipboardCheck, Package, StickyNote, Truck } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { t } from '@/i18n/t'
import type { YardEntryFormInput } from '../../schemas/yardEntry.schema'
import { CONDITION_STATUS_OPTIONS } from '../../types/yardEntry.type'
import { isExtraFilled, toNullableNumber } from '../../utils/entryForm'
import { DriverIdImageField } from '../DriverIdImage'
import type { ExtraSection } from './ExtraSections'
import { Field } from './Field'

const selectClassName = 'input w-full'
const textareaClassName = 'input w-full resize-none'

/** The optional groups of an entry: goods, driver, inspection and notes. */
export function entryExtraSections({
  register,
  errors,
  values,
  idImage,
  perEntry = true,
}: {
  register: UseFormRegister<YardEntryFormInput>
  errors: FieldErrors<YardEntryFormInput>
  values: YardEntryFormInput
  idImage: React.ComponentProps<typeof DriverIdImageField>
  /** False for a batch: what differs between its entries (weight, seal...) is asked in their rows. */
  perEntry?: boolean
}): ExtraSection[] {
  const isParcels = values.cargo_type === 'parcels'

  const sections: ExtraSection[] = [
    {
      id: 'cargo',
      label: t('البضاعة'),
      icon: <Package className="h-4 w-4" />,
      filled: isExtraFilled('cargo', values),
      content: (
        <>
          {perEntry && !isParcels && (
            <Field label={t('وصف الحمولة')} htmlFor="item-description" error={errors.item_description?.message}>
              <Input id="item-description" {...register('item_description')} />
            </Field>
          )}
          <Field label={t('وصف البضاعة')} error={errors.goods_description?.message}>
            <Input {...register('goods_description')} />
          </Field>
          {perEntry && (
            <Field label={t('الوزن (كجم)')} error={errors.weight_kg?.message}>
              <Input type="number" min={0} step="0.01" {...register('weight_kg', toNullableNumber)} />
            </Field>
          )}
          {perEntry && isParcels && (
            <>
              <Field label={t('الحجم (م³)')} error={errors.volume_cbm?.message}>
                <Input type="number" min={0} step="0.01" {...register('volume_cbm', toNullableNumber)} />
              </Field>
              <Field label={t('عدد الطرود')} error={errors.packages_count?.message}>
                <Input type="number" min={0} {...register('packages_count', toNullableNumber)} />
              </Field>
              <Field label={t('رقم الختم')} error={errors.seal_number?.message}>
                <Input {...register('seal_number')} dir="ltr" />
              </Field>
            </>
          )}
          <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-3">
            {(
              [
                ['is_hazardous', t('مواد خطرة')],
                ['is_refrigerated', t('مبرّد')],
                ['needs_special_handling', t('يحتاج معالجة خاصة')],
              ] as const
            ).map(([name, label]) => (
              <label key={name} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <input type="checkbox" {...register(name)} className="rounded" />
                {label}
              </label>
            ))}
          </div>
        </>
      ),
    },
    {
      id: 'driver',
      label: t('السائق والمركبة'),
      icon: <Truck className="h-4 w-4" />,
      filled: isExtraFilled('driver', values) || idImage.file !== null || idImage.saved !== null,
      content: (
        <>
          <Field label={t('اسم السائق')} error={errors.driver_name?.message}>
            <Input {...register('driver_name')} />
          </Field>
          <Field label={t('هاتف السائق')} error={errors.driver_phone?.message}>
            <Input {...register('driver_phone')} dir="ltr" />
          </Field>
          <Field label={t('رقم إقامة السائق')} htmlFor="driver-id-number" error={errors.driver_id_number?.message}>
            <Input id="driver-id-number" {...register('driver_id_number')} dir="ltr" inputMode="numeric" autoComplete="off" />
          </Field>
          <Field label={t('لوحة المركبة')} error={errors.vehicle_plate?.message}>
            <Input {...register('vehicle_plate')} dir="ltr" />
          </Field>
          <Field label={t('رقم إشعار النقل')} error={errors.transport_notice_number?.message}>
            <Input {...register('transport_notice_number')} dir="ltr" />
          </Field>
          <Field label={t('صورة هوية السائق')} htmlFor="driver-id-image" className="sm:col-span-2 lg:col-span-3">
            <DriverIdImageField {...idImage} />
          </Field>
        </>
      ),
    },
    {
      id: 'inspection',
      label: t('المعاينة والاستلام'),
      icon: <ClipboardCheck className="h-4 w-4" />,
      filled: isExtraFilled('inspection', values),
      content: (
        <>
          <Field label={t('حالة المعاينة')}>
            <select {...register('condition_status', toNullableNumber)} className={selectClassName}>
              {CONDITION_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('حالة الحمولة عند الاستلام')} error={errors.condition_on_entry?.message}>
            <Input {...register('condition_on_entry')} placeholder={t('سليم / تالف...')} />
          </Field>
          <Field label={t('ملاحظات المعاينة')} error={errors.inspection_notes?.message} className="sm:col-span-2 lg:col-span-3">
            <textarea {...register('inspection_notes')} rows={2} className={textareaClassName} />
          </Field>
        </>
      ),
    },
    {
      id: 'notes',
      label: t('الملاحظات'),
      icon: <StickyNote className="h-4 w-4" />,
      filled: isExtraFilled('notes', values),
      content: (
        <div className="grid grid-cols-1 gap-4 sm:col-span-2 md:grid-cols-2 lg:col-span-3">
          <Field label={t('ملاحظات عامة')} error={errors.notes?.message}>
            <textarea {...register('notes')} rows={2} className={textareaClassName} />
          </Field>
          <Field label={t('تعليمات خاصة')} error={errors.special_instructions?.message}>
            <textarea {...register('special_instructions')} rows={2} className={textareaClassName} />
          </Field>
        </div>
      ),
    },
  ]

  // A person's details are asked with the owner (OwnerFields).
  return values.owner_type === 'person' ? sections.filter(({ id }) => id !== 'driver') : sections
}
