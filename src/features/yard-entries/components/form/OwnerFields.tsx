import { Controller, type Control, type FieldErrors, type UseFormRegister, type UseFormSetValue } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { t } from '@/i18n/t'
import type { YardEntryFormInput } from '../../schemas/yardEntry.schema'
import { DriverIdImageField } from '../DriverIdImage'
import { ChoiceGroup } from './ChoiceGroup'
import { Field } from './Field'

/** Whose cargo it is: a client from the list, or a person whose details are typed here. */
export function OwnerFields({
  ownerType,
  control,
  register,
  setValue,
  errors,
  idImage,
}: {
  ownerType: 'client' | 'person'
  control: Control<YardEntryFormInput>
  register: UseFormRegister<YardEntryFormInput>
  setValue: UseFormSetValue<YardEntryFormInput>
  errors: FieldErrors<YardEntryFormInput>
  idImage: React.ComponentProps<typeof DriverIdImageField>
}) {
  return (
    <>
      <Field label={t('صاحب الشحنة')}>
        <ChoiceGroup<'client' | 'person'>
          label={t('صاحب الشحنة')}
          value={ownerType}
          onChange={(value) => {
            setValue('owner_type', value)
            // The name of the person it was before.
            if (value === 'client') setValue('external_customer_name', '')
          }}
          options={[
            { value: 'client', label: t('عميل') },
            { value: 'person', label: t('شخص') },
          ]}
        />
      </Field>

      {ownerType === 'client' ? (
        <Field label={t('العميل')}>
          <Controller
            name="client_id"
            control={control}
            render={({ field }) => (
              <ClientSelect
                value={field.value ?? null}
                onChange={field.onChange}
                allowEmpty
                emptyLabel={t('— بدون عميل —')}
                className="input w-full"
              />
            )}
          />
        </Field>
      ) : (
        <div className="col-span-full space-y-4 rounded-xl border border-navy-100 bg-navy-50 p-4">
          <p className="text-sm text-slate-600">{t('بيانات الشخص (غالبًا السائق). الدفع عند الخروج نقدي فقط.')}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={t('الاسم')} htmlFor="person-name" required error={errors.driver_name?.message && t(errors.driver_name.message)}>
              <Input id="person-name" {...register('driver_name')} autoComplete="off" />
            </Field>
            <Field label={t('رقم الهاتف')} htmlFor="person-phone" error={errors.driver_phone?.message}>
              <Input id="person-phone" {...register('driver_phone')} dir="ltr" inputMode="tel" autoComplete="off" />
            </Field>
            <Field label={t('رقم الهوية / الإقامة')} htmlFor="person-id-number" error={errors.driver_id_number?.message}>
              <Input id="person-id-number" {...register('driver_id_number')} dir="ltr" inputMode="numeric" autoComplete="off" />
            </Field>
            <Field label={t('لوحة المركبة')} htmlFor="person-plate" error={errors.vehicle_plate?.message}>
              <Input id="person-plate" {...register('vehicle_plate')} dir="ltr" autoComplete="off" />
            </Field>
            <Field label={t('صورة الهوية')} htmlFor="driver-id-image" className="col-span-full">
              <DriverIdImageField {...idImage} />
            </Field>
          </div>
        </div>
      )}
    </>
  )
}
