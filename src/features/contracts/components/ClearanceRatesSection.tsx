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
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import {
  useClearanceRates,
  useCreateClearanceRate,
  useUpdateClearanceRate,
  useDeleteClearanceRate,
} from '../hooks/useClearanceRates'
import { clearanceRateSchema, type ClearanceRateFormInput } from '../schemas/contract.schema'
import type { ContractClearanceRate, CreateClearanceRateInput } from '../types/contract.type'
import {
  CARGO_CATEGORIES,
  CARGO_CATEGORY_LABELS,
  formatMoney,
} from '../utils/contractLabels'
import { t } from '@/i18n/t'

interface ClearanceRatesSectionProps {
  contractId: number
}

const DEFAULTS: ClearanceRateFormInput = {
  cargo_category: 'mixed_container',
  base_price: 0,
  additional_container_price: null,
  is_active: true,
}

export function ClearanceRatesSection({ contractId }: ClearanceRatesSectionProps) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ContractClearanceRate | null>(null)
  const { data, isLoading, error } = useClearanceRates(contractId, {
    per_page: 50,
    status: 'all',
  })
  const { mutate: createRate, isPending: isCreating } = useCreateClearanceRate(contractId)
  const { mutate: updateRate, isPending: isUpdating } = useUpdateClearanceRate(contractId)
  const { mutate: deleteRate } = useDeleteClearanceRate(contractId)
  const rates = getPaginatedItems(data)
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setError,
    setValue,
    formState: { errors },
  } = useForm<ClearanceRateFormInput>({
    resolver: zodResolver(clearanceRateSchema),
    defaultValues: DEFAULTS,
  })

  const cargoCategory = watch('cargo_category')

  const openCreate = () => {
    setEditing(null)
    reset(DEFAULTS)
    setOpen(true)
  }

  const openEdit = (rate: ContractClearanceRate) => {
    setEditing(rate)
    reset({
      cargo_category: rate.cargo_category,
      base_price: Number(rate.base_price),
      additional_container_price:
        rate.additional_container_price == null
          ? null
          : Number(rate.additional_container_price),
      is_active: rate.is_active,
    })
    setOpen(true)
  }

  const applyServerErrors = (err: unknown) => {
    const fieldErrors = getValidationErrors(err)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof ClearanceRateFormInput, {
        type: 'server',
        message: messages[0],
      })
    }
  }

  const onSubmit = (form: ClearanceRateFormInput) => {
    const payload: CreateClearanceRateInput = {
      cargo_category: form.cargo_category,
      base_price: form.base_price,
      is_active: form.is_active,
      additional_container_price:
        form.cargo_category === 'mixed_container'
          ? (form.additional_container_price ?? null)
          : undefined,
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
          <h2 className="font-semibold text-slate-800">{t('أسعار التخليص')}</h2>
          <p className="text-sm text-slate-500">
            
            {t('السعر الأساسي (أول حاوية) وسعر الحاويات الإضافية حسب نوع الحمولة')}
          </p>
        </div>
        <Can permission="contract-clearance-rates.store">
          <Button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            
            {t('إضافة سعر')}
          </Button>
        </Can>
      </div>

      {error && (
        <p className="text-sm text-red-500">{t('تعذر تحميل أسعار التخليص')}</p>
      )}

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('نوع الحمولة')}</th>
                <th className="table-header-cell">{t('سعر أول حاوية / الأساسي')}</th>
                <th className="table-header-cell">{t('سعر الحاويات الإضافية')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={3} cols={5} />
              ) : rates.length === 0 ? (
                <EmptyState title={t('لا توجد أسعار تخليص')} description={t('أضف سعراً لهذا العقد')} />
              ) : (
                rates.map((rate) => (
                  <tr key={rate.id} className="table-row">
                    <td className="table-cell">
                      {t(CARGO_CATEGORY_LABELS[rate.cargo_category]) ?? rate.cargo_category}
                    </td>
                    <td className="table-cell font-mono">{formatMoney(rate.base_price)}</td>
                    <td className="table-cell font-mono">
                      {rate.cargo_category === 'mixed_container'
                        ? formatMoney(rate.additional_container_price)
                        : '—'}
                    </td>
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
                        <Can permission="contract-clearance-rates.update">
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            onClick={() => openEdit(rate)}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </Can>
                        <Can permission="contract-clearance-rates.destroy">
                          <button
                            type="button"
                            className="btn-ghost btn-sm text-red-600"
                            onClick={() => {
                              if (confirm(t('حذف سعر التخليص؟'))) deleteRate(rate.id)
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
              {editing ? t('تعديل سعر التخليص') : t('إضافة سعر تخليص')}
            </h3>

            <div className="space-y-2">
              <Label>{t('نوع الحمولة')}</Label>
              <select
                className="input w-full"
                {...register('cargo_category')}
                onChange={(e) => {
                  const value = e.target.value as ClearanceRateFormInput['cargo_category']
                  setValue('cargo_category', value)
                  if (value !== 'mixed_container') {
                    setValue('additional_container_price', null)
                  }
                }}
              >
                {CARGO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t(CARGO_CATEGORY_LABELS[c])}
                  </option>
                ))}
              </select>
              {errors.cargo_category && (
                <p className="text-sm text-red-500">{errors.cargo_category.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>
                {cargoCategory === 'mixed_container'
                  ? t('سعر أول حاوية (base_price)')
                  : t('السعر الأساسي (base_price)')}
              </Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('base_price', { valueAsNumber: true })}
                dir="ltr"
              />
              {errors.base_price && (
                <p className="text-sm text-red-500">{errors.base_price.message}</p>
              )}
            </div>

            {cargoCategory === 'mixed_container' && (
              <div className="space-y-2">
                <Label>{t('سعر الحاويات الإضافية')}</Label>
                <Controller
                  name="additional_container_price"
                  control={control}
                  render={({ field }) => (
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      dir="ltr"
                      value={field.value ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value
                        field.onChange(raw === '' ? null : Number(raw))
                      }}
                    />
                  )}
                />
                <p className="text-xs text-slate-500">
                  
                  {t('اختياري — إن تُرك فارغاً تُستخدم قيمة السعر الأساسي للحاويات الإضافية')}
                </p>
                {errors.additional_container_price && (
                  <p className="text-sm text-red-500">
                    {errors.additional_container_price.message}
                  </p>
                )}
              </div>
            )}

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
