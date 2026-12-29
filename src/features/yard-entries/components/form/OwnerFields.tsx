import { useState } from 'react'
import { Controller, type Control, type FieldErrors, type UseFormRegister, type UseFormSetValue } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { t } from '@/i18n/t'
import type { YardEntryFormInput } from '../../schemas/yardEntry.schema'
import { DriverIdImageField } from '../DriverIdImage'
import { YardClientSelect } from '../YardClientSelect'
import { ChoiceGroup } from './ChoiceGroup'
import { Field } from './Field'
import { WalkInHint } from './WalkInHint'

/** Whose cargo it is: a client from the list, or an unregistered one (always cash) whose details are typed here. */
export function OwnerFields({
  ownerType,
  idNumber,
  control,
  register,
  setValue,
  errors,
  idImage,
}: {
  ownerType: 'client' | 'person'
  /** As typed, of the unregistered client. */
  idNumber: string
  control: Control<YardEntryFormInput>
  register: UseFormRegister<YardEntryFormInput>
  setValue: UseFormSetValue<YardEntryFormInput>
  errors: FieldErrors<YardEntryFormInput>
  idImage: React.ComponentProps<typeof DriverIdImageField>
}) {
  // Found by the ID number: may be a transport client, not in the yards' list yet.
  const [found, setFound] = useState(false)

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
            { value: 'person', label: t('عميل نقدي غير مسجل') },
          ]}
        />
      </Field>

      {ownerType === 'client' ? (
        <Field label={t('العميل')} required error={errors.client_id?.message && t(errors.client_id.message)}>
          <Controller
            name="client_id"
            control={control}
            render={({ field }) => (
              <YardClientSelect
                value={field.value ?? null}
                onChange={field.onChange}
                className="input w-full"
                allClients={found}
              />
            )}
          />
        </Field>
      ) : (
        <div className="col-span-full space-y-4 rounded-xl border border-navy-100 bg-navy-50 p-4">
          <p className="text-sm text-slate-600">{t('بيانات العميل (غالبًا السائق). الدفع نقدي فقط، والفاتورة تصدر باسمه.')}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={t('الاسم')} htmlFor="person-name" required error={errors.driver_name?.message && t(errors.driver_name.message)}>
              <Input id="person-name" {...register('driver_name')} autoComplete="off" />
            </Field>
            <Field label={t('رقم الهاتف')} htmlFor="person-phone" required error={errors.driver_phone?.message && t(errors.driver_phone.message)}>
              <Input id="person-phone" {...register('driver_phone')} dir="ltr" inputMode="tel" autoComplete="off" />
            </Field>
            <Field label={t('رقم الهوية / الإقامة')} htmlFor="person-id-number" required error={errors.driver_id_number?.message && t(errors.driver_id_number.message)}>
              <Input id="person-id-number" {...register('driver_id_number')} dir="ltr" inputMode="numeric" autoComplete="off" />
            </Field>
            <Field label={t('لوحة المركبة')} htmlFor="person-plate" error={errors.vehicle_plate?.message}>
              <Input id="person-plate" {...register('vehicle_plate')} dir="ltr" autoComplete="off" />
            </Field>
            <WalkInHint
              idNumber={idNumber}
              onPickClient={(clientId) => {
                setFound(true)
                setValue('owner_type', 'client')
                setValue('external_customer_name', '')
                setValue('client_id', clientId, { shouldValidate: true })
              }}
              onFill={(person) => {
                setValue('driver_name', person.name, { shouldValidate: true })
                setValue('driver_phone', person.phone, { shouldValidate: true })
              }}
            />
            <Field label={t('صورة الهوية')} htmlFor="driver-id-image" className="col-span-full">
              <DriverIdImageField {...idImage} />
            </Field>
          </div>
        </div>
      )}
    </>
  )
}
