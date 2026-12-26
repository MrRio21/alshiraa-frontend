import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, CreditCard, Loader2, LogOut, UserCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { yardEntryKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { yardExitService } from '../api/yardExitService'
import { useYardEntry } from '../hooks/useYardEntries'
import { useCreateYardExit, useUpdateYardExit } from '../hooks/useYardExits'
import { yardExitSchema, type YardExitFormInput } from '../schemas/yardExit.schema'
import { getEntryCargoLabel, getEntryContainerNote, getEntryYardName, type YardEntry } from '../types/yardEntry.type'
import type { CreateYardExitInput, YardExit } from '../types/yardExit.type'
import { creditDueDate, getEntryClientPaymentType, isPersonEntry, PAYMENT_TYPE_LABELS } from '../utils/exitPayment'
import { entrySlotLabel } from '../utils/groupEntriesByBatch'
import {
  emptyToNull,
  formatYardDateTime,
  formatYardMoney,
  formatYardStayDuration,
  localInputToIso,
  toDateTimeLocalValue,
} from '../utils/yardStay'
import { ExitPaymentFields } from './form/ExitPaymentFields'
import { Field } from './form/Field'
import { YardEntryServicesSection } from './YardEntryServicesSection'
import { t } from '@/i18n/t'

const LIST = '/yards/outbound'

/** The check-out of one container: its time, charges, receiver and payment. Also corrects a saved one. */
export function YardExitPage() {
  const { entryId } = useParams()
  const id = Number(entryId) || 0
  const { data: entry, isLoading, error } = useYardEntry(id)

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!entry) {
    return (
      <div className="p-8 text-center text-slate-600">
        <p>{t('السجل غير موجود')}</p>
        {error && <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>}
      </div>
    )
  }

  return <ExitForm key={entry.id} entry={entry} />
}

/** Amounts come from the API as text ("150.00"). */
const toNumber = (value: number | string | null | undefined) => (value == null ? null : Number(value))
const optionalNumber = { setValueAs: (value: unknown) => (value === '' || value == null ? null : Number(value)) }

function formDefaults(entry: YardEntry): YardExitFormInput {
  const exit = entry.exit
  if (!exit) {
    return { exited_at: '', payment_type: getEntryClientPaymentType(entry), payment_method: 'cash', payment_reference: '', payment_due_date: '' }
  }
  return {
    exited_at: toDateTimeLocalValue(exit.exited_at),
    free_days_used: exit.free_days_used,
    storage_amount: toNumber(exit.storage_amount),
    services_amount: toNumber(exit.services_amount),
    extra_fees: toNumber(exit.extra_fees),
    condition_on_exit: exit.condition_on_exit ?? '',
    inspection_notes: exit.inspection_notes ?? '',
    released_to_name: exit.released_to_name || exit.receiver_name || '',
    released_to_phone: exit.released_to_phone || exit.receiver_phone || '',
    notes: exit.notes ?? '',
    payment_type: isPersonEntry(entry) ? 'cash' : (exit.payment_type ?? getEntryClientPaymentType(entry)),
    payment_method: exit.payment_method ?? 'cash',
    payment_reference: exit.payment_reference ?? '',
    payment_due_date: exit.payment_due_date ?? '',
  }
}

function ExitForm({ entry }: { entry: YardEntry }) {
  const navigate = useNavigate()
  const exit = entry.exit ?? null
  const canSave = useAuthStore((state) => state.hasPermission(exit ? 'yard-exits.update' : 'yard-exits.store'))
  const canLeave = exit !== null || entry.status === 'active'

  const create = useCreateYardExit(entry.id, entry.yard_id)
  const update = useUpdateYardExit(entry.id)
  const isSaving = create.isPending || update.isPending

  const form = useForm<YardExitFormInput>({ resolver: zodResolver(yardExitSchema), defaultValues: formDefaults(entry) })
  const { register, handleSubmit, watch, setError, formState } = form
  const { errors } = formState

  const clientType = getEntryClientPaymentType(entry)
  const creditDays = Number(entry.client?.credit_days ?? 0)
  const exitedAt = watch('exited_at')
  const defaultDueDate = creditDueDate(exitedAt ? new Date(exitedAt) : new Date(), creditDays)

  const charges: CreateYardExitInput = {
    exited_at: localInputToIso(exitedAt) ?? undefined,
    free_days_used: watch('free_days_used') ?? null,
    storage_amount: watch('storage_amount') ?? null,
    services_amount: watch('services_amount') ?? null,
    extra_fees: watch('extra_fees') ?? null,
  }

  const onSubmit = (data: YardExitFormInput) => {
    const dueDate = data.payment_due_date || defaultDueDate
    if (!data.payment_type) {
      setError('payment_type', { message: t('اختر طريقة الدفع: نقدي أو آجل') })
      return
    }
    if (data.payment_type === 'credit' && !dueDate) {
      setError('payment_due_date', { message: t('حدد تاريخ الاستحقاق') })
      return
    }

    const payload: CreateYardExitInput = {
      ...charges,
      condition_on_exit: emptyToNull(data.condition_on_exit),
      inspection_notes: emptyToNull(data.inspection_notes),
      released_to_name: emptyToNull(data.released_to_name),
      released_to_phone: emptyToNull(data.released_to_phone),
      notes: emptyToNull(data.notes),
      payment_type: data.payment_type,
      payment_method: data.payment_type === 'cash' ? (data.payment_method ?? 'cash') : null,
      payment_reference: data.payment_type === 'cash' ? emptyToNull(data.payment_reference) : null,
      payment_due_date: data.payment_type === 'credit' ? dueDate : null,
    }

    if (exit) update.mutate(payload, { onSuccess: () => navigate('/yard-exits') })
    else create.mutate(payload, { onSuccess: () => navigate(LIST) })
  }

  const clientName = entry.client?.name_ar || entry.client?.name || entry.external_customer_name

  return (
    <div className="space-y-5 animate-slide-up">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to={exit ? '/yard-exits' : LIST} className="transition-colors hover:text-navy-700">
            {exit ? t('سجلات الخروج') : t('تسجيل الخروج من الساحة')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <bdi dir="ltr">{entry.entry_number}</bdi>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {exit ? t('تعديل بيانات الخروج') : t('خروج')} <bdi>{getEntryCargoLabel(entry)}</bdi>
        </h1>
      </div>

      <dl className="card grid grid-cols-2 gap-x-4 gap-y-5 p-4 sm:gap-x-6 sm:p-6 lg:grid-cols-4">
        <Fact label={isPersonEntry(entry) ? t('شخص') : t('العميل')} hint={clientType && t(PAYMENT_TYPE_LABELS[clientType])}>
          {clientName || '—'}
        </Fact>
        <Fact label={t('الموقع')} hint={getEntryYardName(entry)}>
          <bdi dir="ltr">{entrySlotLabel(entry)}</bdi>
        </Fact>
        <Fact label={t('وقت الدخول')} hint={getEntryContainerNote(entry)}>
          {formatYardDateTime(entry.entered_at)}
        </Fact>
        <Fact label={t('مدة البقاء')}>{formatYardStayDuration(entry.entered_at, exit?.exited_at ?? charges.exited_at)}</Fact>
      </dl>

      {!canLeave ? (
        <p className="card p-6 text-center text-slate-600">{t('لا يمكن تسجيل خروج إلا لحاوية داخل الساحة.')}</p>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-5">
            <YardEntryServicesSection entryId={entry.id} yardId={entry.yard_id} locked={!!exit} />

            <form id="yard-exit-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <FormSectionCard icon={<LogOut className="h-5 w-5" />} title={t('الخروج والرسوم')}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label={t('وقت الخروج')} htmlFor="exited-at">
                    <Input id="exited-at" type="datetime-local" {...register('exited_at')} dir="ltr" />
                    {!exit && <p className="text-xs text-slate-500">{t('اتركه فارغًا لتسجيل الوقت الحالي')}</p>}
                  </Field>
                  {entry.free_days > 0 && (
                    <Field label={t('أيام مجانية مستخدمة')} htmlFor="free-days" error={errors.free_days_used?.message}>
                      <Input id="free-days" type="number" min={0} max={entry.free_days} placeholder={t('تلقائي')} {...register('free_days_used', optionalNumber)} />
                    </Field>
                  )}
                  <Field label={t('رسوم التخزين')} htmlFor="storage-amount" error={errors.storage_amount?.message}>
                    <Input id="storage-amount" type="number" step="0.01" min={0} placeholder={t('تلقائي')} {...register('storage_amount', optionalNumber)} />
                  </Field>
                  <Field label={t('رسوم الخدمات')} htmlFor="services-amount" error={errors.services_amount?.message}>
                    <Input id="services-amount" type="number" step="0.01" min={0} placeholder={t('تلقائي')} {...register('services_amount', optionalNumber)} />
                  </Field>
                  <Field label={t('رسوم إضافية')} htmlFor="extra-fees" error={errors.extra_fees?.message}>
                    <Input id="extra-fees" type="number" step="0.01" min={0} placeholder="0.00" {...register('extra_fees', optionalNumber)} />
                  </Field>
                </div>
                <p className="mt-3 text-xs text-slate-500">{t('اترك رسوم التخزين والخدمات فارغة ليحسبها النظام.')}</p>
              </FormSectionCard>

              <FormSectionCard icon={<CreditCard className="h-5 w-5" />} title={t('الدفع')}>
                <ExitPaymentFields form={form} clientType={clientType} cashOnly={isPersonEntry(entry)} creditDays={creditDays} defaultDueDate={defaultDueDate} />
              </FormSectionCard>

              <FormSectionCard icon={<UserCheck className="h-5 w-5" />} title={t('الاستلام والمعاينة')}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label={t('اسم المستلم')} htmlFor="receiver-name" error={errors.released_to_name?.message}>
                    <Input id="receiver-name" {...register('released_to_name')} />
                  </Field>
                  <Field label={t('هاتف المستلم')} htmlFor="receiver-phone" error={errors.released_to_phone?.message}>
                    <Input id="receiver-phone" {...register('released_to_phone')} dir="ltr" />
                  </Field>
                  <Field label={t('حالة الحمولة عند الخروج')} htmlFor="exit-condition" error={errors.condition_on_exit?.message}>
                    <Input id="exit-condition" {...register('condition_on_exit')} placeholder={t('سليم / تالف...')} />
                  </Field>
                  <Field label={t('ملاحظات المعاينة عند الخروج')} htmlFor="exit-inspection" error={errors.inspection_notes?.message}>
                    <Input id="exit-inspection" {...register('inspection_notes')} />
                  </Field>
                  <Field label={t('ملاحظات')} htmlFor="exit-notes" error={errors.notes?.message} className="sm:col-span-2">
                    <Input id="exit-notes" {...register('notes')} />
                  </Field>
                </div>
              </FormSectionCard>
            </form>
          </div>

          <aside className="card space-y-4 p-4 sm:p-6 lg:sticky lg:top-4">
            <h2 className="font-semibold text-slate-800">{t('حساب الخروج')}</h2>
            {exit ? <SavedCharges exit={exit} /> : <PreviewCharges entryId={entry.id} charges={charges} enabled={canSave} />}
            {canSave && (
              <Button type="submit" form="yard-exit-form" disabled={isSaving} className="w-full">
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                {exit ? t('حفظ التعديلات') : t('تأكيد الخروج')}
              </Button>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}

function Fact({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-1 break-words font-bold text-slate-800">{children}</dd>
      {hint && <dd className="mt-0.5 text-sm text-slate-500">{hint}</dd>}
    </div>
  )
}

/** What leaving would cost with what is typed now, as the server will charge it. */
function PreviewCharges({ entryId, charges, enabled }: { entryId: number; charges: CreateYardExitInput; enabled: boolean }) {
  const key = useDebouncedValue(JSON.stringify(charges), 400)
  const { data, error, isFetching } = useQuery({
    // Under the entry's key, so adding a service refreshes it too.
    queryKey: [...yardEntryKeys.detail(entryId), 'exit-preview', key],
    queryFn: () => yardExitService.preview(entryId, JSON.parse(key) as CreateYardExitInput),
    enabled,
    placeholderData: keepPreviousData,
    retry: false,
  })

  if (error) {
    const fields = getValidationErrors(error)
    return <p className="text-sm text-red-600">{(fields && Object.values(fields).flat()[0]) ?? getErrorMessage(error)}</p>
  }
  if (!data) return enabled ? <Loader2 className="h-5 w-5 animate-spin text-navy-700" /> : null
  return <Charges charges={data} isStale={isFetching} />
}

function SavedCharges({ exit }: { exit: YardExit }) {
  return (
    <>
      <Charges charges={exit} />
      <p className="text-xs text-slate-500">{t('هذه المبالغ المحفوظة؛ أي تعديل يُحسب عند الحفظ.')}</p>
    </>
  )
}

type ChargeLines = Pick<YardExit, 'storage_days' | 'extra_days' | 'storage_amount' | 'services_amount' | 'extra_fees' | 'total_amount'>

function Charges({ charges, isStale = false }: { charges: ChargeLines; isStale?: boolean }) {
  const lines: [string, ReactNode][] = [
    [t('أيام التخزين'), charges.storage_days],
    ...(charges.extra_days ? [[t('أيام إضافية'), charges.extra_days] as [string, ReactNode]] : []),
    [t('رسوم التخزين'), formatYardMoney(charges.storage_amount)],
    [t('رسوم الخدمات'), formatYardMoney(charges.services_amount)],
    [t('رسوم إضافية'), formatYardMoney(charges.extra_fees)],
  ]

  return (
    <dl className={`space-y-2 text-sm transition-opacity ${isStale ? 'opacity-60' : ''}`}>
      {lines.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-3">
          <dt className="text-slate-500">{label}</dt>
          <dd className="font-medium text-slate-800">{value}</dd>
        </div>
      ))}
      <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
        <dt className="font-semibold text-slate-800">{t('الإجمالي')}</dt>
        <dd className="text-xl font-bold text-navy-700">{formatYardMoney(charges.total_amount)}</dd>
      </div>
    </dl>
  )
}
