import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Trash2, Plus, Loader2 } from 'lucide-react'
import {
  useContainers,
  useAddContainer,
  useUpdateContainer,
  useRemoveContainer,
} from '../hooks/useContainers'
import { containerSchema, type ContainerInput } from '../schemas/shipment.schema'
import type { Container } from '../types/shipment.type'
import { ContainerStatus } from '../types/shipment.type'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Package } from 'lucide-react'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const optionalNumber = {
  setValueAs: (value: string) =>
    value === '' || Number.isNaN(Number(value)) ? undefined : Number(value),
}

const STATUS_LABELS: Record<ContainerStatus, string> = {
  [ContainerStatus.PendingAssignment]: 'بانتظار التخصيص',
  [ContainerStatus.Assigned]: 'تم التخصيص',
  [ContainerStatus.InTransit]: 'في النقل',
  [ContainerStatus.Delivered]: 'تم التسليم',
  [ContainerStatus.Returned]: 'تم الإرجاع',
}

const STATUS_BADGE_CLASS: Record<ContainerStatus, string> = {
  [ContainerStatus.PendingAssignment]: 'badge badge-warning',
  [ContainerStatus.Assigned]: 'badge badge-primary',
  [ContainerStatus.InTransit]: 'badge badge-info',
  [ContainerStatus.Delivered]: 'badge badge-success',
  [ContainerStatus.Returned]: 'badge badge-secondary',
}

interface ShipmentContainersTabProps {
  shipmentId: number
}

function containerToFormValues(container: Container): ContainerInput {
  return {
    container_number: container.container_number,
    goods_type: container.goods_type ?? undefined,
    weight_kg: container.weight_kg ?? undefined,
    quantity: container.quantity ?? undefined,
    from_city: container.from_city ?? undefined,
    to_city: container.to_city ?? undefined,
    temperature: container.temperature ?? undefined,
    status: container.status,
    vehicle_info: container.vehicle_info ?? undefined,
  }
}

export function ShipmentContainersTab({ shipmentId }: ShipmentContainersTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingContainer, setEditingContainer] = useState<Container | undefined>()

  const { data: containers, isLoading, isError } = useContainers(shipmentId)
  const { mutate: addContainer, isPending: isAdding } = useAddContainer(shipmentId)
  const { mutate: updateContainer, isPending: isUpdating } = useUpdateContainer(shipmentId)
  const { mutate: removeContainer } = useRemoveContainer(shipmentId)

  const isPending = isAdding || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContainerInput>({
    resolver: zodResolver(containerSchema),
    defaultValues: { status: ContainerStatus.PendingAssignment },
  })

  const openCreate = () => {
    setEditingContainer(undefined)
    reset({ status: ContainerStatus.PendingAssignment })
    setDialogOpen(true)
  }

  const openEdit = (container: Container) => {
    setEditingContainer(container)
    reset(containerToFormValues(container))
    setDialogOpen(true)
  }

  const closeDialog = () => {
    setDialogOpen(false)
    setEditingContainer(undefined)
  }

  const onSubmit = (data: ContainerInput) => {
    if (editingContainer) {
      updateContainer(
        { containerId: editingContainer.id, data },
        { onSuccess: () => closeDialog() }
      )
    } else {
      addContainer(data, { onSuccess: () => closeDialog() })
    }
  }

  const handleDelete = (container: Container) => {
    if (confirm(`هل أنت متأكد من حذف الحاوية ${container.container_number}؟`)) {
      removeContainer(container.id)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">الحاويات</h3>
        <button type="button" className="btn-primary btn-sm" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          إضافة حاوية
        </button>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">رقم الحاوية</th>
                <th className="table-header-cell">نوع البضاعة</th>
                <th className="table-header-cell">الوزن (kg)</th>
                <th className="table-header-cell">الكمية</th>
                <th className="table-header-cell">من</th>
                <th className="table-header-cell">إلى</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell">معلومات المركبة</th>
                <th className="table-header-cell">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={4} cols={8} />
              ) : isError ? (
                <EmptyState
                  title="تعذّر تحميل الحاويات"
                  description="حدث خطأ أثناء جلب بيانات الحاويات. حاول تحديث الصفحة."
                  icon={Package}
                  colSpan={9}
                />
              ) : !containers?.length ? (
                <EmptyState
                  title="لا توجد حاويات"
                  description="أضف حاوية لتتبع البضائع المرتبطة بهذه الشحنة"
                  icon={Package}
                  action={{ label: 'إضافة حاوية', onClick: openCreate }}
                  colSpan={9}
                />
              ) : (
                containers.map((container) => (
                  <tr key={container.id} className="table-row">
                    <td className="table-cell mono text-xs">{container.container_number}</td>
                    <td className="table-cell">{container.goods_type ?? '—'}</td>
                    <td className="table-cell">{container.weight_kg ?? '—'}</td>
                    <td className="table-cell">{container.quantity ?? '—'}</td>
                    <td className="table-cell">{container.from_city ?? '—'}</td>
                    <td className="table-cell">{container.to_city ?? '—'}</td>
                    <td className="table-cell">
                      <span className={STATUS_BADGE_CLASS[container.status]}>
                        {STATUS_LABELS[container.status]}
                      </span>
                    </td>
                    <td className="table-cell">{container.vehicle_info ?? '—'}</td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="btn-ghost p-1.5 text-navy-700 hover:bg-navy-50 rounded-lg"
                          onClick={() => openEdit(container)}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                          onClick={() => handleDelete(container)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="max-w-lg" dir="rtl">
          <DialogHeader>
            <DialogTitle>
              {editingContainer ? 'تعديل الحاوية' : 'إضافة حاوية'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>رقم الحاوية</Label>
              <Input {...register('container_number')} />
              {errors.container_number && (
                <p className="text-sm text-red-500">{errors.container_number.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>نوع البضاعة</Label>
                <Input {...register('goods_type')} />
              </div>
              <div className="space-y-2">
                <Label>الحالة</Label>
                <select
                  {...register('status', { valueAsNumber: true })}
                  className={selectClassName}
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>الوزن (kg)</Label>
                <Input type="number" step="0.01" {...register('weight_kg', optionalNumber)} />
              </div>
              <div className="space-y-2">
                <Label>الكمية</Label>
                <Input type="number" {...register('quantity', optionalNumber)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>من مدينة</Label>
                <Input {...register('from_city')} />
              </div>
              <div className="space-y-2">
                <Label>إلى مدينة</Label>
                <Input {...register('to_city')} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>درجة الحرارة</Label>
                <Input type="number" step="0.1" {...register('temperature', optionalNumber)} />
              </div>
              <div className="space-y-2">
                <Label>معلومات المركبة</Label>
                <Input {...register('vehicle_info')} />
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-2">
              <Button type="button" variant="outline" onClick={closeDialog}>
                إلغاء
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
                {editingContainer ? 'حفظ التعديلات' : 'إضافة'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
