import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Loader2, Pencil, Plus, Power, Route, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Can } from '@/components/shared/Can'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { PlacePicker } from '@/features/places/components/PlacePicker'
import { placeLabel } from '@/features/places/types/place.type'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import {
  useCreateDriverAllowanceRate,
  useDeleteDriverAllowanceRate,
  useDriverAllowanceRates,
  useUpdateDriverAllowanceRate,
} from '../../hooks/useDriverAllowanceRates'
import {
  driverAllowanceRateSchema,
  type DriverAllowanceRateFormInput,
} from '../../schemas/driverAllowanceRate.schema'
import type { DriverAllowanceRate, DriverAllowanceRateInput } from '../../types/driverAllowanceRate.type'
import {
  EmptyValue,
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
  StatusPill,
} from '../shared/TransportRegisterTable'
import { TransportTablePaginationFooter } from '../shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '../shared/TransportListFilters'
import { TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS } from '../../utils/transportEnums'
import { t } from '@/i18n/t'

const PERMISSION = 'driver-allowance-rates'
const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

const DEFAULTS: DriverAllowanceRateFormInput = {
  from: { type: 'port', id: 0 },
  to: { type: 'city', id: 0 },
  amount: '',
  is_active: true,
  notes: '',
}

function toPayload(form: DriverAllowanceRateFormInput): DriverAllowanceRateInput {
  return {
    from_place_id: form.from.id,
    to_place_id: form.to.id,
    amount: Number(form.amount),
    is_active: form.is_active,
    notes: form.notes?.trim() || null,
  }
}

/** رد السائق tab: one amount per route for every trip-allowance driver. */
export function DriverAllowanceRoutesTab() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<DriverAllowanceRate | null>(null)

  const { data, isLoading, error } = useDriverAllowanceRates({
    page,
    per_page: 15,
    search: search || undefined,
    status,
  })
  const create = useCreateDriverAllowanceRate()
  const update = useUpdateDriverAllowanceRate()
  const remove = useDeleteDriverAllowanceRate()
  const rates = getPaginatedItems(data)
  const total = getTotalCount(data)
  const isPending = create.isPending || update.isPending

  const {
    handleSubmit,
    reset,
    control,
    register,
    setError,
    formState: { errors },
  } = useForm<DriverAllowanceRateFormInput>({
    resolver: zodResolver(driverAllowanceRateSchema),
    defaultValues: DEFAULTS,
  })

  const statusLabel = TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const chips = status !== 'all' && statusLabel ? [{ key: 'status', label: t(statusLabel) }] : []

  const openCreate = () => {
    setEditing(null)
    reset(DEFAULTS)
    setOpen(true)
  }

  const openEdit = (rate: DriverAllowanceRate) => {
    setEditing(rate)
    reset({
      from: { type: rate.from_place?.type ?? 'city', id: rate.from_place_id },
      to: { type: rate.to_place?.type ?? 'city', id: rate.to_place_id },
      amount: String(Number(rate.amount)),
      is_active: rate.is_active,
      notes: rate.notes ?? '',
    })
    setOpen(true)
  }

  const applyServerErrors = (err: unknown) => {
    const fieldErrors = getValidationErrors(err)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      const target = field.startsWith('from_') ? 'from' : field.startsWith('to_') ? 'to' : field
      setError(target as keyof DriverAllowanceRateFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (form: DriverAllowanceRateFormInput) => {
    const payload = toPayload(form)
    const done = { onSuccess: () => setOpen(false), onError: applyServerErrors }
    if (editing) update.mutate({ id: editing.id, data: payload }, done)
    else create.mutate(payload, done)
  }

  const routeName = (rate: DriverAllowanceRate) => `${placeLabel(rate.from_place)} ← ${placeLabel(rate.to_place)}`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {t('مبلغ رد السائق لكل وجهة — نفس المبلغ لكل السائقين الذين يعملون برد سائق')} — {total} {t('سجل')}
        </p>
        <Can permission={`${PERMISSION}.store`}>
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t('إضافة وجهة')}
          </button>
        </Can>
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث باسم المدينة أو الميناء أو الساحة...')}
        chips={chips}
        onClearChip={() => {
          setStatus('all')
          setPage(1)
        }}
        onReset={() => {
          setStatus('all')
          setPage(1)
        }}
        panelId="driver-allowance-filters"
      >
        <TransportFilterField label={t('الحالة')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[160px]')}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as typeof status)
              setPage(1)
            }}
          >
            {TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
      </TransportListFilters>

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل رد السائق')}</p> : null}

      <RegisterTable
        columns={[
          { key: 'from', label: t('من') },
          { key: 'to', label: t('إلى') },
          { key: 'amount', label: t('المبلغ') },
          { key: 'notes', label: t('ملاحظات') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={
          !isLoading && rates.length > 0 ? (
            <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
          ) : null
        }
      >
        {isLoading ? (
          <RegisterSkeleton cols={6} />
        ) : rates.length === 0 ? (
          <EmptyState
            title={t('لا توجد وجهات')}
            description={t('أضف وجهة ومبلغ رد السائق لها')}
            icon={Route}
            colSpan={6}
            action={hasPermission(`${PERMISSION}.store`) ? { label: t('إضافة وجهة'), onClick: openCreate } : undefined}
          />
        ) : (
          rates.map((rate) => (
            <RegisterRow key={rate.id}>
              <RegisterCell>
                <span className="font-medium text-slate-800">{placeLabel(rate.from_place)}</span>
              </RegisterCell>
              <RegisterCell>
                <span className="flex items-center gap-1.5 font-medium text-slate-800">
                  <ArrowLeft className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                  {placeLabel(rate.to_place)}
                </span>
              </RegisterCell>
              <RegisterCell>
                <span dir="ltr" className="font-mono font-semibold text-slate-800">
                  {formatMoney(rate.amount)}
                </span>
              </RegisterCell>
              <RegisterCell>{rate.notes ? <span className="text-sm text-slate-600">{rate.notes}</span> : <EmptyValue />}</RegisterCell>
              <RegisterCell>
                <StatusPill isActive={rate.is_active} />
              </RegisterCell>
              <RegisterCell actions>
                <div className="flex items-center justify-center gap-0.5">
                  <Can permission={`${PERMISSION}.update`}>
                    <button
                      type="button"
                      className={cn(ACTION_BTN, 'hover:bg-navy-50 hover:text-navy-700')}
                      title={t('تعديل')}
                      aria-label={`${t('تعديل')} ${routeName(rate)}`}
                      onClick={() => openEdit(rate)}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className={cn(ACTION_BTN, 'hover:bg-amber-50 hover:text-amber-700')}
                      title={rate.is_active ? t('إيقاف') : t('تفعيل')}
                      aria-label={`${rate.is_active ? t('إيقاف') : t('تفعيل')} ${routeName(rate)}`}
                      onClick={() => update.mutate({ id: rate.id, data: { is_active: !rate.is_active } })}
                    >
                      <Power className="h-4 w-4" />
                    </button>
                  </Can>
                  <Can permission={`${PERMISSION}.destroy`}>
                    <button
                      type="button"
                      className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
                      title={t('حذف')}
                      aria-label={`${t('حذف')} ${routeName(rate)}`}
                      onClick={() => {
                        if (confirm(`${t('حذف رد السائق للوجهة')} "${routeName(rate)}"؟`)) remove.mutate(rate.id)
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </Can>
                </div>
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="card w-full max-w-lg space-y-4 bg-white p-6"
            data-testid="driver-allowance-form"
          >
            <h3 className="font-semibold text-slate-800">{editing ? t('تعديل رد السائق') : t('إضافة وجهة رد سائق')}</h3>

            <div className="space-y-2">
              <Label>
                {t('من')} <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="from"
                control={control}
                render={({ field }) => <PlacePicker value={field.value} onChange={field.onChange} />}
              />
              {errors.from ? <p className="text-sm text-red-500">{errors.from.message}</p> : null}
            </div>

            <div className="space-y-2">
              <Label>
                {t('إلى')} <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="to"
                control={control}
                render={({ field }) => <PlacePicker value={field.value} onChange={field.onChange} />}
              />
              {errors.to ? <p className="text-sm text-red-500">{errors.to.message}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="driver-allowance-amount">
                {t('مبلغ رد السائق')} <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="amount"
                control={control}
                render={({ field }) => (
                  <NumberInput
                    id="driver-allowance-amount"
                    value={field.value}
                    onValueChange={field.onChange}
                    unit={t('ر.س')}
                    className="pr-12"
                  />
                )}
              />
              {errors.amount ? <p className="text-sm text-red-500">{errors.amount.message}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="driver-allowance-notes">{t('ملاحظات')}</Label>
              <textarea id="driver-allowance-notes" className="input min-h-[64px]" {...register('notes')} />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('is_active')} />
              {t('نشط')}
            </label>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t('إلغاء')}
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
                {t('حفظ')}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
