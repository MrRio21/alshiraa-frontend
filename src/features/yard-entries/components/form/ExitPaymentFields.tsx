import type { UseFormReturn } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { t } from '@/i18n/t'
import type { YardExitFormInput } from '../../schemas/yardExit.schema'
import type { YardPaymentMethod, YardPaymentType } from '../../types/yardExit.type'
import { PAYMENT_METHOD_LABELS, PAYMENT_TYPE_LABELS } from '../../utils/exitPayment'
import { ChoiceGroup } from './ChoiceGroup'
import { Field } from './Field'

/** Paid now (and how), or on credit until a date. Starts from what the client is registered as. */
export function ExitPaymentFields({
  form,
  clientType,
  cashOnly,
  creditDays,
  defaultDueDate,
}: {
  form: UseFormReturn<YardExitFormInput>
  clientType: YardPaymentType | null
  /** Brought by a person, not a client: credit is not offered. */
  cashOnly: boolean
  creditDays: number
  /** Used while the user has not typed a date; follows the exit time. */
  defaultDueDate: string
}) {
  const { register, watch, setValue, clearErrors, formState } = form
  const type = watch('payment_type') ?? null
  const method = watch('payment_method') ?? 'cash'
  const { errors } = formState

  return (
    <div className="space-y-5">
      <Field label={t('طريقة الدفع')} required error={errors.payment_type?.message}>
        <ChoiceGroup<YardPaymentType>
          label={t('طريقة الدفع')}
          value={type}
          onChange={(value) => {
            setValue('payment_type', value, { shouldDirty: true })
            clearErrors(['payment_type', 'payment_due_date'])
          }}
          options={(cashOnly ? (['cash'] as const) : (['cash', 'credit'] as const)).map((value) => ({ value, label: t(PAYMENT_TYPE_LABELS[value]) }))}
        />
        <p className="text-sm text-slate-500">
          {cashOnly
            ? t('شخص غير مسجل كعميل: الدفع نقدي فقط')
            : clientType === null
            ? t('لا يوجد عميل مسجل على هذا الدخول')
            : clientType === 'cash'
              ? t('العميل مسجل: نقدي')
              : creditDays > 0
                ? t('العميل مسجل: آجل، {{days}} يوم', { days: creditDays })
                : t('العميل مسجل: آجل')}
        </p>
        {type === 'credit' && clientType === 'cash' && (
          <p className="text-sm font-medium text-amber-700">{t('هذا العميل مسجل نقدي، والخروج سيُسجَّل آجل.')}</p>
        )}
      </Field>

      {type === 'cash' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t('وسيلة الدفع')}>
            <ChoiceGroup<YardPaymentMethod>
              label={t('وسيلة الدفع')}
              value={method}
              onChange={(value) => setValue('payment_method', value, { shouldDirty: true })}
              options={(['cash', 'card', 'bank_transfer'] as const).map((value) => ({
                value,
                label: t(PAYMENT_METHOD_LABELS[value]),
              }))}
            />
          </Field>
          {method !== 'cash' && (
            <Field label={t('مرجع الدفع')} htmlFor="payment-reference" error={errors.payment_reference?.message}>
              <Input id="payment-reference" {...register('payment_reference')} dir="ltr" autoComplete="off" />
            </Field>
          )}
        </div>
      )}

      {type === 'credit' && (
        <Field
          label={t('تاريخ الاستحقاق')}
          htmlFor="payment-due-date"
          required
          error={errors.payment_due_date?.message}
          className="sm:max-w-xs"
        >
          <Input
            id="payment-due-date"
            type="date"
            value={watch('payment_due_date') || defaultDueDate}
            onChange={(event) => {
              setValue('payment_due_date', event.target.value, { shouldDirty: true })
              clearErrors('payment_due_date')
            }}
          />
        </Field>
      )}
    </div>
  )
}
