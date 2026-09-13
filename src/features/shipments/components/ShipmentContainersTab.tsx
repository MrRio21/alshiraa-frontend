import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Pencil, Trash2, Loader2, Container } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { getValidationErrors } from '@/lib/axios'
import {
  useContainers,
  useAddContainer,
  useUpdateContainer,
  useRemoveContainer,
} from '../hooks/useContainers'
import {
  shipmentContainerSchema,
  type ShipmentContainerFormInput,
} from '../schemas/shipment.schema'
import type { ShipmentContainer } from '../types/shipment.type'
import {
  CONTAINER_STATUSES,
  CONTAINER_STATUS_LABELS,
  formatQty,
} from '../utils/shipmentLabels'
import { canMutateShipmentContainers } from '../utils/shipmentWorkflow'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'

interface ShipmentContainersTabProps {
  shipmentId: number
  readOnly?: boolean
  applicable?: boolean
  /** True when the shipment has left Operation. Entry still passes readOnly. */
  operationLocked?: boolean
  /** Required for Operation-stage mutations. Override after Operation does not need this. */
  isCurrentAssignee?: boolean
}

const DEFAULTS: ShipmentContainerFormInput = {
  container_number: '',
  container_size: '',
  container_type: '',
  seal_number: '',
  gross_weight: null,
  free_days: null,
  last_free_day: '',
  return_due_at: '',
  current_status: 'registered',
  notes: '',
}

export function ShipmentContainersTab({
  shipmentId,
  readOnly = false,
  applicable = true,
  operationLocked = false,
  isCurrentAssignee = false,
}: ShipmentContainersTabProps) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ShipmentContainer | null>(null)
  const hasOverride = useAuthStore((state) =>
    state.hasPermission('shipments.override-operation-lock')
  )
  const { data: containers, isLoading, error } = useContainers(shipmentId, applicable)
  const { mutate: addContainer, isPending: isCreating } = useAddContainer(shipmentId)
  const { mutate: updateContainer, isPending: isUpdating } = useUpdateContainer(shipmentId)
  const { mutate: removeContainer } = useRemoveContainer(shipmentId)
  const isPending = isCreating || isUpdating
  const list = containers ?? []
  const canMutate = canMutateShipmentContainers({
    applicable,
    readOnly,
    operationLocked,
    hasOverride,
    isCurrentAssignee,
  })

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ShipmentContainerFormInput>({
    resolver: zodResolver(shipmentContainerSchema),
    defaultValues: DEFAULTS,
  })

  if (!applicable) {
    return (
      <div className="card p-6">
        <h2 className="font-semibold text-slate-800">{t('الحاويات')}</h2>
        <p className="text-sm text-slate-500 mt-2">{t('غير منطبق — هذه الشحنة ليست بنظام الحاويات.')}</p>
      </div>
    )
  }

  const openCreate = () => {
    setEditing(null)
    reset(DEFAULTS)
    setOpen(true)
  }

  const openEdit = (container: ShipmentContainer) => {
    setEditing(container)
    reset({
      container_number: container.container_number,
      container_size: container.container_size ?? '',
      container_type: container.container_type ?? '',
      seal_number: container.seal_number ?? '',
      gross_weight:
        container.gross_weight == null ? null : Number(container.gross_weight),
      free_days: container.free_days,
      last_free_day: container.last_free_day ?? '',
      return_due_at: container.return_due_at?.slice(0, 10) ?? '',
      current_status:
        (container.current_status as ShipmentContainerFormInput['current_status']) ||
        'registered',
      notes: container.notes ?? '',
    })
    setOpen(true)
  }

  const applyServerErrors = (err: unknown) => {
    const fieldErrors = getValidationErrors(err)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof ShipmentContainerFormInput, {
        type: 'server',
        message: messages[0],
      })
    }
  }

  const onSubmit = (form: ShipmentContainerFormInput) => {
    if (!form.container_number.trim()) {
      setError('container_number', { type: 'manual', message: t('رقم الحاوية مطلوب') })
      return
    }
    const payload = {
      container_number: form.container_number.trim(),
      container_size: form.container_size?.trim() || null,
      container_type: form.container_type?.trim() || null,
      seal_number: form.seal_number?.trim() || null,
      gross_weight: form.gross_weight ?? null,
      free_days: form.free_days ?? null,
      last_free_day: form.last_free_day?.trim() || null,
      return_due_at: form.return_due_at?.trim() || null,
      current_status: form.current_status,
      notes: form.notes?.trim() || null,
    }

    if (editing) {
      updateContainer(
        { containerId: editing.id, data: payload },
        { onSuccess: () => setOpen(false), onError: applyServerErrors }
      )
    } else {
      addContainer(payload, {
        onSuccess: () => setOpen(false),
        onError: applyServerErrors,
      })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-800">{t('حاويات الشحنة')}</h2>
          <p className="text-sm text-slate-500">
            {readOnly
              ? t('الحاويات مقفلة بعد مغادرة مرحلة التشغيل')
              : operationLocked && !canMutate
                ? t('الحاويات مقفلة بعد مغادرة مرحلة التشغيل')
                : operationLocked
                  ? t('تصحيح الحاويات يتطلب صلاحية تجاوز قفل العمليات')
                  : t('إدارة حاويات الشحنة')}
          </p>
        </div>
        {canMutate && (
          <Can permission="containers.store">
            <Button type="button" className="btn-primary w-full sm:w-auto" onClick={openCreate}>
              <Plus className="w-4 h-4" />
              
              {t('إضافة حاوية')}
            </Button>
          </Can>
        )}
      </div>

      {error && <p className="text-sm text-red-500">{t('تعذر تحميل الحاويات')}</p>}

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('رقم الحاوية')}</th>
                <th className="table-header-cell">{t('الحجم')}</th>
                <th className="table-header-cell">{t('النوع')}</th>
                <th className="table-header-cell">{t('الختم')}</th>
                <th className="table-header-cell">{t('الوزن')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('إجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={3} cols={7} />
              ) : list.length === 0 ? (
                <EmptyState
                  title={t('لا توجد حاويات')}
                  description={
                    canMutate
                      ? t('أضف حاوية لهذه الشحنة')
                      : t('لا توجد حاويات مسجّلة لهذه الشحنة')
                  }
                  icon={Container}
                />
              ) : (
                list.map((container) => (
                  <tr key={container.id} className="table-row">
                    <td className="table-cell font-mono">{container.container_number}</td>
                    <td className="table-cell">{container.container_size || '—'}</td>
                    <td className="table-cell">{container.container_type || '—'}</td>
                    <td className="table-cell">{container.seal_number || '—'}</td>
                    <td className="table-cell">{formatQty(container.gross_weight)}</td>
                    <td className="table-cell">
                      {t(CONTAINER_STATUS_LABELS[
                        container.current_status as keyof typeof CONTAINER_STATUS_LABELS
                      ]) ?? container.current_status}
                    </td>
                    <td className="table-cell">
                      {!canMutate ? (
                        <span className="text-xs text-slate-400">{t('للقراءة فقط')}</span>
                      ) : (
                        <div className="flex gap-1">
                          <Can permission="containers.update">
                            <button
                              type="button"
                              className="btn-ghost btn-sm"
                              onClick={() => openEdit(container)}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          </Can>
                          <Can permission="containers.destroy">
                            <button
                              type="button"
                              className="btn-ghost btn-sm text-red-600"
                              onClick={() => {
                                if (
                                  confirm(
                                    `حذف الحاوية "${container.container_number}"؟`
                                  )
                                ) {
                                  removeContainer(container.id)
                                }
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </Can>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && canMutate && (
        <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="card max-h-[calc(100dvh-2rem)] w-full max-w-lg space-y-4 overflow-y-auto bg-white p-4 sm:p-6"
          >
            <h3 className="font-semibold text-slate-800">
              {editing ? t('تعديل حاوية') : t('إضافة حاوية')}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2 md:col-span-2">
                <Label>
                  
                  {t('رقم الحاوية')} <span className="text-red-500">*</span>
                </Label>
                <Input {...register('container_number')} dir="ltr" className="font-mono" />
                {errors.container_number && (
                  <p className="text-sm text-red-500">{errors.container_number.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>{t('الحجم')}</Label>
                <Input {...register('container_size')} dir="ltr" placeholder="40" />
              </div>
              <div className="space-y-2">
                <Label>{t('النوع')}</Label>
                <Input {...register('container_type')} dir="ltr" placeholder="HC" />
              </div>
              <div className="space-y-2">
                <Label>{t('رقم الختم')}</Label>
                <Input {...register('seal_number')} dir="ltr" />
              </div>
              <div className="space-y-2">
                <Label>{t('الوزن الإجمالي')}</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  dir="ltr"
                  {...register('gross_weight', {
                    setValueAs: (v) => (v === '' || v == null ? null : Number(v)),
                  })}
                />
              </div>
              <div className="space-y-2">
                <Label>{t('الحالة')}</Label>
                <select className="input w-full" {...register('current_status')}>
                  {CONTAINER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {t(CONTAINER_STATUS_LABELS[s])}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>{t('ملاحظات')}</Label>
                <textarea className="input w-full min-h-[60px]" {...register('notes')} />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => setOpen(false)}>
                
                {t('إلغاء')}
              </Button>
              <Button type="submit" className="w-full sm:w-auto" disabled={isPending}>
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
