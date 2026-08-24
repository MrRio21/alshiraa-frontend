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
import { CitySelect } from '@/features/cities/components/CitySelect'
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

interface TransportRatesSectionProps {
  contractId: number
}

const DEFAULTS: TransportRateFormInput = {
  from_city_id: 0,
  to_city_id: 0,
  cargo_category: 'mixed_container',
  price: 0,
  is_active: true,
}

export function TransportRatesSection({ contractId }: TransportRatesSectionProps) {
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
      from_city_id: rate.from_city_id,
      to_city_id: rate.to_city_id,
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
      setError(field as keyof TransportRateFormInput, {
        type: 'server',
        message: messages[0],
      })
    }
  }

  const onSubmit = (form: TransportRateFormInput) => {
    const payload: CreateTransportRateInput = {
      from_city_id: form.from_city_id,
      to_city_id: form.to_city_id,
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

  const cityLabel = (
    city: { name_ar?: string } | null | undefined,
    id: number
  ) => city?.name_ar ?? `#${id}`

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-slate-800">أسعار النقل</h2>
          <p className="text-sm text-slate-500">من مدينة → إلى مدينة حسب نوع الحمولة</p>
        </div>
        <Can permission="contract-transport-rates.store">
          <Button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            إضافة سعر
          </Button>
        </Can>
      </div>

      {error && <p className="text-sm text-red-500">تعذر تحميل أسعار النقل</p>}

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">من</th>
                <th className="table-header-cell">إلى</th>
                <th className="table-header-cell">نوع الحمولة</th>
                <th className="table-header-cell">السعر</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell w-28">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={3} cols={6} />
              ) : rates.length === 0 ? (
                <EmptyState title="لا توجد أسعار نقل" description="أضف سعراً لهذا العقد" />
              ) : (
                rates.map((rate) => (
                  <tr key={rate.id} className="table-row">
                    <td className="table-cell">
                      {cityLabel(rate.from_city, rate.from_city_id)}
                    </td>
                    <td className="table-cell">{cityLabel(rate.to_city, rate.to_city_id)}</td>
                    <td className="table-cell">
                      {CARGO_CATEGORY_LABELS[rate.cargo_category] ?? rate.cargo_category}
                    </td>
                    <td className="table-cell font-mono">{formatMoney(rate.price)}</td>
                    <td className="table-cell">
                      <span
                        className={
                          rate.is_active ? 'badge badge-success' : 'badge badge-secondary'
                        }
                      >
                        {rate.is_active ? 'نشط' : 'غير نشط'}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <Can permission="contract-transport-rates.update">
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            onClick={() => openEdit(rate)}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </Can>
                        <Can permission="contract-transport-rates.destroy">
                          <button
                            type="button"
                            className="btn-ghost btn-sm text-red-600"
                            onClick={() => {
                              if (confirm('حذف سعر النقل؟')) deleteRate(rate.id)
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
              {editing ? 'تعديل سعر النقل' : 'إضافة سعر نقل'}
            </h3>

            <div className="space-y-2">
              <Label>من مدينة</Label>
              <Controller
                name="from_city_id"
                control={control}
                render={({ field }) => (
                  <CitySelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                    allowEmpty
                  />
                )}
              />
              {errors.from_city_id && (
                <p className="text-sm text-red-500">{errors.from_city_id.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>إلى مدينة</Label>
              <Controller
                name="to_city_id"
                control={control}
                render={({ field }) => (
                  <CitySelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                    allowEmpty
                  />
                )}
              />
              {errors.to_city_id && (
                <p className="text-sm text-red-500">{errors.to_city_id.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>نوع الحمولة</Label>
              <select className="input w-full" {...register('cargo_category')}>
                {CARGO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CARGO_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label>السعر</Label>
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
              نشط
            </label>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
                حفظ
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
