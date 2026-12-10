import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { ServiceSelect } from '@/features/services/components/ServiceSelect'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import {
  useServiceRates,
  useCreateServiceRate,
  useUpdateServiceRate,
  useDeleteServiceRate,
} from '../hooks/useServiceRates'
import { serviceRateSchema, type ServiceRateFormInput } from '../schemas/contract.schema'
import type { ContractServiceRate, CreateServiceRateInput } from '../types/contract.type'
import { formatMoney } from '../utils/contractLabels'
import { t } from '@/i18n/t'
import { useCanSeePrices } from '@/hooks/useCanSeePrices'
import { localizedName } from '@/i18n/locale'

interface ServiceRatesSectionProps {
  contractId: number
}

const DEFAULTS: ServiceRateFormInput = {
  service_id: 0,
  price: 0,
  is_active: true,
}

export function ServiceRatesSection({ contractId }: ServiceRatesSectionProps) {
  // Rates are prices: only users who can see prices see or write them.
  const canSeePrices = useCanSeePrices()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ContractServiceRate | null>(null)
  const { data, isLoading, error } = useServiceRates(contractId, {
    per_page: 50,
    status: 'all',
  })
  const { mutate: createRate, isPending: isCreating } = useCreateServiceRate(contractId)
  const { mutate: updateRate, isPending: isUpdating } = useUpdateServiceRate(contractId)
  const { mutate: deleteRate } = useDeleteServiceRate(contractId)
  const rates = getPaginatedItems(data)
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<ServiceRateFormInput>({
    resolver: zodResolver(serviceRateSchema),
    defaultValues: DEFAULTS,
  })

  const openCreate = () => {
    setEditing(null)
    reset(DEFAULTS)
    setOpen(true)
  }

  const openEdit = (rate: ContractServiceRate) => {
    setEditing(rate)
    reset({
      service_id: rate.service_id,
      price: Number(rate.price),
      is_active: rate.is_active,
    })
    setOpen(true)
  }

  const applyServerErrors = (err: unknown) => {
    const fieldErrors = getValidationErrors(err)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof ServiceRateFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (form: ServiceRateFormInput) => {
    const payload: CreateServiceRateInput = {
      service_id: form.service_id,
      price: form.price,
      is_active: form.is_active,
    }

    if (editing) {
      updateRate(
        { rateId: editing.id, data: payload },
        { onSuccess: () => setOpen(false), onError: applyServerErrors }
      )
    } else {
      createRate(payload, { onSuccess: () => setOpen(false), onError: applyServerErrors })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-slate-800">{t('أسعار الخدمات')}</h2>
          <p className="text-sm text-slate-500">{t('سعر كل خدمة من كتالوج الخدمات لهذا العقد')}</p>
        </div>
        <Can permission="contract-service-rates.store">
          {canSeePrices ? (
          <Button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            {t('إضافة سعر')}
          </Button>
          ) : null}
        </Can>
      </div>

      {error && <p className="text-sm text-red-500">{t('تعذر تحميل أسعار الخدمات')}</p>}

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الكود')}</th>
                <th className="table-header-cell">{t('الخدمة')}</th>
                {canSeePrices && <th className="table-header-cell">{t('السعر')}</th>}
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={3} cols={5} />
              ) : rates.length === 0 ? (
                <EmptyState title={t('لا توجد أسعار خدمات')} description={t('أضف سعراً لهذا العقد')} />
              ) : (
                rates.map((rate) => (
                  <tr key={rate.id} className="table-row">
                    <td className="table-cell font-mono text-sm">{rate.service?.code ?? '—'}</td>
                    <td className="table-cell">
                      {rate.service ? localizedName(rate.service) : `#${rate.service_id}`}
                    </td>
                    {canSeePrices && <td className="table-cell font-mono">{formatMoney(rate.price)}</td>}
                    <td className="table-cell">
                      <span className={rate.is_active ? 'badge badge-success' : 'badge badge-secondary'}>
                        {rate.is_active ? t('نشط') : t('غير نشط')}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <Can permission="contract-service-rates.update">
                          {canSeePrices ? (
                          <button type="button" className="btn-ghost btn-sm" onClick={() => openEdit(rate)}>
                            <Pencil className="w-4 h-4" />
                          </button>
                          ) : null}
                        </Can>
                        <Can permission="contract-service-rates.destroy">
                          <button
                            type="button"
                            className="btn-ghost btn-sm text-red-600"
                            onClick={() => {
                              if (confirm(t('حذف سعر الخدمة؟'))) deleteRate(rate.id)
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </Can>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={handleSubmit(onSubmit)} className="card w-full max-w-md space-y-4 p-6 bg-white">
            <h3 className="font-semibold text-slate-800">
              {editing ? t('تعديل سعر الخدمة') : t('إضافة سعر خدمة')}
            </h3>

            <div className="space-y-2">
              <Label>{t('الخدمة')}</Label>
              <Controller
                name="service_id"
                control={control}
                render={({ field }) => (
                  <ServiceSelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                    allowEmpty
                  />
                )}
              />
              {errors.service_id && <p className="text-sm text-red-500">{errors.service_id.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>{t('السعر')}</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('price', { valueAsNumber: true })}
                dir="ltr"
              />
              {errors.price && <p className="text-sm text-red-500">{errors.price.message}</p>}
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
                {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
                {t('حفظ')}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
