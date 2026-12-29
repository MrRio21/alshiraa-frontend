import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, CreditCard, Loader2, LogOut, UserCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { YARD_INVOICES_INDEX, YARD_INVOICES_STORE } from '@/features/accounting/constants/permissions'
import { INVOICE_SIDES } from '@/features/accounting/constants/invoiceSides'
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
import { getEntryClientPaymentType, isPersonEntry, PAYMENT_TYPE_LABELS } from '../utils/exitPayment'
import { entrySlotLabel } from '../utils/groupEntriesByBatch'
import {
  emptyToNull,
  formatYardDateTime,
  formatYardMoney,
  formatYardStayDuration,
  localInputToIso,
  toDateTimeLocalValue,
} from '../utils/yardStay'
import { isAnotherDay } from '../utils/corrections'
import { exitInvoicePath } from '../utils/exitState'
import { CorrectionReason } from './form/CorrectionReason'
import { OverCreditNotice } from './form/OverCreditNotice'
import { Field } from './form/Field'
import { ExitInvoiceStep } from './ExitInvoiceStep'
import { WaitingExitNotice } from './ReleaseExit'
import { YardEntryServicesSection } from './YardEntryServicesSection'
import { t } from '@/i18n/t'

const LIST = '/yards/outbound'

/** The check-out of one container: its time, charges and receiver. Also corrects a saved one. It is paid on its invoice. */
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

  return <ExitForm key={`${entry.id}-${entry.exit?.id ?? 'new'}`} entry={entry} />
}

/** Amounts come from the API as text ("150.00"). */
const toNumber = (value: number | string | null | undefined) => (value == null ? null : Number(value))
const optionalNumber = { setValueAs: (value: unknown) => (value === '' || value == null ? null : Number(value)) }

function formDefaults(entry: YardEntry): YardExitFormInput {
  const exit = entry.exit
  if (!exit) {
    return { exited_at: '' }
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
  }
}

function ExitForm({ entry }: { entry: YardEntry }) {
  const navigate = useNavigate()
  const exit = entry.exit ?? null
  const canSave = useAuthStore((state) => state.hasPermission(exit ? 'yard-exits.update' : 'yard-exits.store'))
  const canIssueInvoice = useAuthStore((state) => state.hasPermission(YARD_INVOICES_STORE))
  const canSeeInvoice = useAuthStore((state) => state.hasPermission(YARD_INVOICES_INDEX))
  const canEditEntry = useAuthStore((state) => state.hasPermission('yard-entries.update'))
  const canUpdateExit = useAuthStore((state) => state.hasPermission('yard-exits.update'))
  const canPassLimit = useAuthStore((state) => state.hasPermission('yard-exits.over-credit'))
  const isInvoiced = Boolean(exit?.is_invoiced)
  // The step after recording the exit: its invoice.
  const [params] = useSearchParams()
  const onInvoiceStep = params.get('step') === 'invoice'
  const invoicing = onInvoiceStep && !isInvoiced && canIssueInvoice && Boolean(entry.client_id) && Number(exit?.total_amount) > 0
  const canLeave = !isInvoiced && (exit !== null || entry.status === 'active')

  const create = useCreateYardExit(entry.id, entry.yard_id)
  const update = useUpdateYardExit(entry.id)
  const isSaving = create.isPending || update.isPending

  const form = useForm<YardExitFormInput>({ resolver: zodResolver(yardExitSchema), defaultValues: formDefaults(entry) })
  const { register, handleSubmit, watch, formState } = form
  const { errors } = formState

  const clientType = getEntryClientPaymentType(entry)
  const exitedAt = watch('exited_at')

  // Dated today (or as it was saved), unless who may correct it gives a reason (YardChargeGuard on the server).
  const isCorrection = isAnotherDay(exitedAt, exit?.exited_at ?? new Date().toISOString())

  const charges: CreateYardExitInput = {
    exited_at: localInputToIso(exitedAt) ?? undefined,
    free_days_used: watch('free_days_used') ?? null,
    storage_amount: watch('storage_amount') ?? null,
    services_amount: watch('services_amount') ?? null,
    extra_fees: watch('extra_fees') ?? null,
  }

  const preview = useExitPreview(entry.id, charges, !exit && canSave)
  const credit = preview.data?.credit
  const overCredit = !exit && Boolean(credit?.exceeded)

  const onSubmit = (data: YardExitFormInput) => {
    const payload: CreateYardExitInput = {
      ...charges,
      condition_on_exit: emptyToNull(data.condition_on_exit),
      inspection_notes: emptyToNull(data.inspection_notes),
      released_to_name: emptyToNull(data.released_to_name),
      released_to_phone: emptyToNull(data.released_to_phone),
      notes: emptyToNull(data.notes),
      ...(isCorrection && { correction_reason: emptyToNull(data.correction_reason) }),
      ...(overCredit && { over_credit_reason: emptyToNull(data.over_credit_reason) }),
    }

    if (exit) update.mutate(payload, { onSuccess: () => navigate('/yard-exits') })
    else {
      create.mutate(payload, {
        // Whoever issues invoices goes on to this one, on the same page.
        onSuccess: (saved) =>
          navigate(canIssueInvoice && entry.client_id && Number(saved.total_amount) > 0 ? exitInvoicePath(entry.id) : LIST, { replace: true }),
      })
    }
  }

  const clientName = entry.client?.name_ar || entry.client?.name || entry.external_customer_name

  return (
    <div className="space-y-5 animate-slide-up">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to={exit && !onInvoiceStep ? '/yard-exits' : LIST} className="transition-colors hover:text-navy-700">
            {exit && !onInvoiceStep ? t('سجلات الخروج') : t('تسجيل الخروج من الساحة')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <bdi dir="ltr">{entry.entry_number}</bdi>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {invoicing ? t('فاتورة خروج') : isInvoiced || !exit ? t('خروج') : t('تعديل بيانات الخروج')} <bdi>{getEntryCargoLabel(entry)}</bdi>
        </h1>
      </div>

      <dl className="card grid grid-cols-2 gap-x-4 gap-y-5 p-4 sm:gap-x-6 sm:p-6 lg:grid-cols-4">
        <Fact label={isPersonEntry(entry) ? t('عميل نقدي غير مسجل') : t('العميل')} hint={clientType && t(PAYMENT_TYPE_LABELS[clientType])}>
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

      {exit && <WaitingExitNotice entryId={entry.id} yardId={entry.yard_id} exit={exit} hideInvoiceLink={invoicing} />}

      {invoicing && exit ? (
        <>
          <ExitInvoiceStep entry={entry} exit={exit} />
          {canUpdateExit && (
            <Link to={`${LIST}/${entry.id}`} className="inline-block text-sm font-medium text-navy-700 hover:underline">
              {t('تعديل بيانات الخروج')}
            </Link>
          )}
        </>
      ) : isInvoiced && exit ? (
        <p className="card p-6 text-center text-slate-600">
          {t('صدرت فاتورته؛ لا يُعدَّل إلا بعد إلغائها')}{' '}
          {canSeeInvoice && (
            <Link to={`${INVOICE_SIDES.yards.path}/${exit.client_invoice_id}`} className="font-medium text-navy-700 hover:underline">
              {t('عرض الفاتورة')}
            </Link>
          )}
        </p>
      ) : !canLeave ? (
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
                  {isCorrection && <CorrectionReason field={register('correction_reason')} error={errors.correction_reason?.message} />}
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
                <p className="mt-3 text-xs text-slate-500">{t('اترك رسوم التخزين والخدمات فارغة ليحسبها النظام. يمكن زيادة المحسوب ولا يمكن تقليله.')}</p>
              </FormSectionCard>

              <FormSectionCard icon={<CreditCard className="h-5 w-5" />} title={t('الفاتورة والسداد')}>
                <p className="text-sm text-slate-600">
                  {entry.client_id
                    ? clientType === 'cash'
                      ? t('عميل نقدي: الحاوية تبقى في مكانها حتى إصدار الفاتورة وسدادها كاملة، ثم يُؤكد خروجها.')
                      : t('عميل آجل: الحاوية تبقى في مكانها حتى إصدار الفاتورة، ثم يُؤكد خروجها. يُسدد الفاتورة بعد أيام ائتمانه.')
                    : t('لا يوجد عميل: اختره أولًا لتصدر الفاتورة وتخرج الحاوية.')}{' '}
                  {!entry.client_id && canEditEntry && (
                    <Link to={`/yard-entries/${entry.id}/edit`} className="font-medium text-navy-700 hover:underline">
                      {t('اختيار العميل')}
                    </Link>
                  )}
                </p>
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
            {exit ? <SavedCharges exit={exit} /> : <PreviewCharges preview={preview} enabled={canSave} />}
            {overCredit && credit && (
              <OverCreditNotice credit={credit} canPass={canPassLimit} field={register('over_credit_reason')} error={errors.over_credit_reason?.message} />
            )}
            {canSave && (
              <Button type="submit" form="yard-exit-form" disabled={isSaving || (overCredit && !canPassLimit)} className="w-full">
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                {exit ? t('حفظ التعديلات') : t('تسجيل الخروج')}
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
function useExitPreview(entryId: number, charges: CreateYardExitInput, enabled: boolean) {
  const key = useDebouncedValue(JSON.stringify(charges), 400)
  return useQuery({
    // Under the entry's key, so adding a service refreshes it too.
    queryKey: [...yardEntryKeys.detail(entryId), 'exit-preview', key],
    queryFn: () => yardExitService.preview(entryId, JSON.parse(key) as CreateYardExitInput),
    enabled,
    placeholderData: keepPreviousData,
    retry: false,
  })
}

function PreviewCharges({ preview, enabled }: { preview: ReturnType<typeof useExitPreview>; enabled: boolean }) {
  const { data, error, isFetching } = preview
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
