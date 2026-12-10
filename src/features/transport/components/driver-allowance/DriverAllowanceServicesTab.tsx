import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Package, Pencil, Plus, Power, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Can } from '@/components/shared/Can'
import { EmptyState } from '@/components/shared/EmptyState'
import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import {
  useCreateDriverServiceAllowance,
  useDeleteDriverServiceAllowance,
  useDriverServiceAllowances,
  useUpdateDriverServiceAllowance,
} from '../../hooks/useDriverServiceAllowances'
import {
  driverServiceAllowanceSchema,
  type DriverServiceAllowanceFormInput,
} from '../../schemas/driverServiceAllowance.schema'
import type {
  DriverServiceAllowance,
  DriverServiceAllowanceInput,
} from '../../types/driverServiceAllowance.type'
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

/** Same permissions as the route rates (one رد السائق screen). */
const PERMISSION = 'driver-allowance-rates'
const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

const DEFAULTS: DriverServiceAllowanceFormInput = { service_id: 0, amount: '', is_active: true, notes: '' }

function toPayload(form: DriverServiceAllowanceFormInput): DriverServiceAllowanceInput {
  return {
    service_id: form.service_id,
    amount: Number(form.amount),
    is_active: form.is_active,
    notes: form.notes?.trim() || null,
  }
}

/** رد السائق tab: one fixed amount per shipment service for every trip-allowance driver. */
export function DriverAllowanceServicesTab() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<DriverServiceAllowance | null>(null)

  const { data, isLoading, error } = useDriverServiceAllowances({
    page,
    per_page: 15,
    search: search || undefined,
    status,
  })
  const create = useCreateDriverServiceAllowance()
  const update = useUpdateDriverServiceAllowance()
  const remove = useDeleteDriverServiceAllowance()
  const allowances = getPaginatedItems(data)
  const total = getTotalCount(data)
  const isPending = create.isPending || update.isPending

  const {
    handleSubmit,
    reset,
    control,
    register,
    setError,
    formState: { errors },
  } = useForm<DriverServiceAllowanceFormInput>({
    resolver: zodResolver(driverServiceAllowanceSchema),
    defaultValues: DEFAULTS,
  })

  const statusLabel = TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const chips = status !== 'all' && statusLabel ? [{ key: 'status', label: t(statusLabel) }] : []

  const openCreate = () => {
    setEditing(null)
    reset(DEFAULTS)
    setOpen(true)
  }

  const openEdit = (allowance: DriverServiceAllowance) => {
    setEditing(allowance)
    reset({
      service_id: allowance.service_id,
      amount: String(Number(allowance.amount)),
      is_active: allowance.is_active,
      notes: allowance.notes ?? '',
    })
    setOpen(true)
  }

  const applyServerErrors = (err: unknown) => {
    const fieldErrors = getValidationErrors(err)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof DriverServiceAllowanceFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (form: DriverServiceAllowanceFormInput) => {
    const payload = toPayload(form)
    const done = { onSuccess: () => setOpen(false), onError: applyServerErrors }
    if (editing) update.mutate({ id: editing.id, data: payload }, done)
    else create.mutate(payload, done)
  }

  const serviceName = (allowance: DriverServiceAllowance) => localizedName(allowance.service)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {t('مبلغ ثابت للسائق لكل خدمة شحنة — نفس المبلغ لكل السائقين الذين يعملون برد سائق')} — {total} {t('سجل')}
        </p>
        <Can permission={`${PERMISSION}.store`}>
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t('إضافة خدمة')}
          </button>
        </Can>
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث باسم الخدمة أو الكود...')}
        chips={chips}
        onClearChip={() => {
          setStatus('all')
          setPage(1)
        }}
        onReset={() => {
          setStatus('all')
          setPage(1)
        }}
        panelId="driver-service-allowance-filters"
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

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل رد السائق للخدمات')}</p> : null}

      <RegisterTable
        columns={[
          { key: 'service', label: t('الخدمة') },
          { key: 'amount', label: t('المبلغ') },
          { key: 'notes', label: t('ملاحظات') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={
          !isLoading && allowances.length > 0 ? (
            <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
          ) : null
        }
      >
        {isLoading ? (
          <RegisterSkeleton cols={5} />
        ) : allowances.length === 0 ? (
          <EmptyState
            title={t('لا توجد خدمات')}
            description={t('أضف خدمة ومبلغ رد السائق لها')}
            icon={Package}
            colSpan={5}
            action={hasPermission(`${PERMISSION}.store`) ? { label: t('إضافة خدمة'), onClick: openCreate } : undefined}
          />
        ) : (
          allowances.map((allowance) => (
            <RegisterRow key={allowance.id}>
              <RegisterCell>
                <span className="font-medium text-slate-800">{serviceName(allowance)}</span>
                {allowance.service?.code ? (
                  <span className="ms-2 font-mono text-xs text-slate-400">{allowance.service.code}</span>
                ) : null}
              </RegisterCell>
              <RegisterCell>
                <span dir="ltr" className="font-mono font-semibold text-slate-800">
                  {formatMoney(allowance.amount)}
                </span>
              </RegisterCell>
              <RegisterCell>
                {allowance.notes ? <span className="text-sm text-slate-600">{allowance.notes}</span> : <EmptyValue />}
              </RegisterCell>
              <RegisterCell>
                <StatusPill isActive={allowance.is_active} />
              </RegisterCell>
              <RegisterCell actions>
                <div className="flex items-center justify-center gap-0.5">
                  <Can permission={`${PERMISSION}.update`}>
                    <button
                      type="button"
                      className={cn(ACTION_BTN, 'hover:bg-navy-50 hover:text-navy-700')}
                      title={t('تعديل')}
                      aria-label={`${t('تعديل')} ${serviceName(allowance)}`}
                      onClick={() => openEdit(allowance)}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className={cn(ACTION_BTN, 'hover:bg-amber-50 hover:text-amber-700')}
                      title={allowance.is_active ? t('إيقاف') : t('تفعيل')}
                      aria-label={`${allowance.is_active ? t('إيقاف') : t('تفعيل')} ${serviceName(allowance)}`}
                      onClick={() => update.mutate({ id: allowance.id, data: { is_active: !allowance.is_active } })}
                    >
                      <Power className="h-4 w-4" />
                    </button>
                  </Can>
                  <Can permission={`${PERMISSION}.destroy`}>
                    <button
                      type="button"
                      className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
                      title={t('حذف')}
                      aria-label={`${t('حذف')} ${serviceName(allowance)}`}
                      onClick={() => {
                        if (confirm(`${t('حذف رد السائق للخدمة')} "${serviceName(allowance)}"؟`)) remove.mutate(allowance.id)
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
            data-testid="driver-service-allowance-form"
          >
            <h3 className="font-semibold text-slate-800">
              {editing ? t('تعديل رد السائق للخدمة') : t('إضافة رد سائق لخدمة')}
            </h3>

            <div className="space-y-2">
              <Label>
                {t('الخدمة')} <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="service_id"
                control={control}
                render={({ field }) => (
                  <ResourceOptionSelect
                    resourcePath="services"
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                    emptyLabel={t('— اختر الخدمة —')}
                    selectedFallback={
                      editing?.service ? { id: editing.service.id, name: localizedName(editing.service) } : null
                    }
                  />
                )}
              />
              {errors.service_id ? <p className="text-sm text-red-500">{errors.service_id.message}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="driver-service-allowance-amount">
                {t('مبلغ رد السائق')} <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="amount"
                control={control}
                render={({ field }) => (
                  <NumberInput
                    id="driver-service-allowance-amount"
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
              <Label htmlFor="driver-service-allowance-notes">{t('ملاحظات')}</Label>
              <textarea id="driver-service-allowance-notes" className="input min-h-[64px]" {...register('notes')} />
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
