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
import { PlacePicker } from '@/features/places/components/PlacePicker'
import { placeLabel } from '@/features/places/types/place.type'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import {
  useTransportRates,
  useCreateTransportRate,
  useUpdateTransportRate,
  useDeleteTransportRate,
} from '../hooks/useTransportRates'
import { transportRateSchema, type TransportRateFormInput } from '../schemas/contract.schema'
import type { ContractTransportRate, CreateTransportRateInput } from '../types/contract.type'
import {
  CARGO_CATEGORIES,
  CARGO_CATEGORY_LABELS,
  formatMoney,
} from '../utils/contractLabels'
import { t } from '@/i18n/t'
import { useCanSeePrices } from '@/hooks/useCanSeePrices'

interface TransportRatesSectionProps {
  contractId: number
}

const DEFAULTS: TransportRateFormInput = {
  from: { type: 'port', id: 0 },
  to: { type: 'city', id: 0 },
  cargo_category: 'mixed_container',
  price: 0,
  is_active: true,
}

export function TransportRatesSection({ contractId }: TransportRatesSectionProps) {
  // Rates are prices: only users who can see prices see or write them.
  const canSeePrices = useCanSeePrices()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ContractTransportRate | null>(null)
  const { data, isLoading, error } = useTransportRates(contractId, {
    per_page: 50,
    status: 'all',
  })
  const { mutate: createRate, isPending: isCreating } = useCreateTransportRate(contractId)
  const { mutate: updateRate, isPending: isUpdating } = useUpdateTransportRate(contractId)
  const { mutate: deleteRate } = useDeleteTransportRate(contractId)
  const rates = getPaginatedItems(data)
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<TransportRateFormInput>({
    resolver: zodResolver(transportRateSchema),
    defaultValues: DEFAULTS,
  })

  const openCreate = () => {
    setEditing(null)
    reset(DEFAULTS)
    setOpen(true)
  }

  const openEdit = (rate: ContractTransportRate) => {
    setEditing(rate)
    reset({
      from: { type: rate.from_place?.type ?? 'city', id: rate.from_place_id },
      to: { type: rate.to_place?.type ?? 'city', id: rate.to_place_id },
      cargo_category: rate.cargo_category,
      price: Number(rate.price),
      is_active: rate.is_active,
    })
    setOpen(true)
  }

  const applyServerErrors = (err: unknown) => {
    const fieldErrors = getValidationErrors(err)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      const target = field.startsWith('from_') ? 'from' : field.startsWith('to_') ? 'to' : field
      setError(target as keyof TransportRateFormInput, {
        type: 'server',
        message: messages[0],
      })
    }
  }

  const onSubmit = (form: TransportRateFormInput) => {
    const payload: CreateTransportRateInput = {
      from_place_id: form.from.id,
      to_place_id: form.to.id,
      cargo_category: form.cargo_category,
      price: form.price,
      is_active: form.is_active,
    }

    if (editing) {
      updateRate(
        { rateId: editing.id, data: payload },
        { onSuccess: () => setOpen(false), onError: applyServerErrors }
      )
    } else {
      createRate(payload, {
        onSuccess: () => setOpen(false),
        onError: applyServerErrors,
      })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-slate-800">{t('أسعار النقل')}</h2>
          <p className="text-sm text-slate-500">{t('من مدينة أو ميناء أو ساحة → إلى أي منها حسب نوع الحمولة')}</p>
        </div>
        <Can permission="contract-transport-rates.store">
          {canSeePrices ? (
          <Button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            
            {t('إضافة سعر')}
          </Button>
          ) : null}
        </Can>
      </div>

      {error && <p className="text-sm text-red-500">{t('تعذر تحميل أسعار النقل')}</p>}

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('من')}</th>
                <th className="table-header-cell">{t('إلى')}</th>
                <th className="table-header-cell">{t('نوع الحمولة')}</th>
                {canSeePrices && <th className="table-header-cell">{t('السعر')}</th>}
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={3} cols={6} />
              ) : rates.length === 0 ? (
                <EmptyState title={t('لا توجد أسعار نقل')} description={t('أضف سعراً لهذا العقد')} />
              ) : (
                rates.map((rate) => (
                  <tr key={rate.id} className="table-row">
                    <td className="table-cell">{placeLabel(rate.from_place)}</td>
                    <td className="table-cell">{placeLabel(rate.to_place)}</td>
                    <td className="table-cell">
                      {t(CARGO_CATEGORY_LABELS[rate.cargo_category]) ?? rate.cargo_category}
                    </td>
                    {canSeePrices && <td className="table-cell font-mono">{formatMoney(rate.price)}</td>}
                    <td className="table-cell">
                      <span
                        className={
                          rate.is_active ? 'badge badge-success' : 'badge badge-secondary'
                        }
                      >
                        {rate.is_active ? t('نشط') : t('غير نشط')}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <Can permission="contract-transport-rates.update">
                          {canSeePrices ? (
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            onClick={() => openEdit(rate)}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          ) : null}
                        </Can>
                        <Can permission="contract-transport-rates.destroy">
                          <button
                            type="button"
                            className="btn-ghost btn-sm text-red-600"
                            onClick={() => {
                              if (confirm(t('حذف سعر النقل؟'))) deleteRate(rate.id)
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
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="card w-full max-w-md space-y-4 p-6 bg-white"
          >
            <h3 className="font-semibold text-slate-800">
              {editing ? t('تعديل سعر النقل') : t('إضافة سعر نقل')}
            </h3>

            <div className="space-y-2">
              <Label>{t('من')}</Label>
              <Controller
                name="from"
                control={control}
                render={({ field }) => <PlacePicker value={field.value} onChange={field.onChange} />}
              />
              {errors.from && <p className="text-sm text-red-500">{errors.from.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>{t('إلى')}</Label>
              <Controller
                name="to"
                control={control}
                render={({ field }) => <PlacePicker value={field.value} onChange={field.onChange} />}
              />
              {errors.to && <p className="text-sm text-red-500">{errors.to.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>{t('نوع الحمولة')}</Label>
              <select className="input w-full" {...register('cargo_category')}>
                {CARGO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t(CARGO_CATEGORY_LABELS[c])}
                  </option>
                ))}
              </select>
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
