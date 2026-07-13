import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Trash2, Plus, Pencil, Paperclip, Download } from 'lucide-react'
import { toast } from 'sonner'
import {
  useShipmentAttachments,
  useUpdateShipmentAttachment,
  useDeleteShipmentAttachment,
} from '../hooks/useShipmentAttachments'
import { useAttachmentNames } from '@/features/attachment-names/hooks/useAttachmentNames'
import { getPaginatedItems } from '@/lib/normalizePagination'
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
import type { ShipmentAttachment } from '../types/shipment.type'
import { buildShipmentAttachmentName, ensureShipmentAttachmentRecord } from '../utils/shipmentAttachmentUtils'
import { attachmentsApi } from '../api/attachments.api'
import { useQueryClient } from '@tanstack/react-query'
import { shipmentAttachmentKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const shipmentAttachmentFormSchema = z.object({
  name: z.string().min(1, 'الاسم مطلوب'),
  attachment_id: z.number().min(1, 'نوع المرفق مطلوب'),
})

type ShipmentAttachmentFormInput = z.infer<typeof shipmentAttachmentFormSchema>

interface ShipmentAttachmentsTabProps {
  shipmentId: number
}

export function ShipmentAttachmentsTab({ shipmentId }: ShipmentAttachmentsTabProps) {
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ShipmentAttachment | undefined>()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const { data: items, isLoading, isError } = useShipmentAttachments(shipmentId)
  const { data: namesData } = useAttachmentNames({ per_page: 100 })
  const attachmentNames = getPaginatedItems(namesData)

  const { mutate: updateItem, isPending: isUpdating } = useUpdateShipmentAttachment(shipmentId)
  const { mutate: deleteItem } = useDeleteShipmentAttachment(shipmentId)

  const [isSaving, setIsSaving] = useState(false)

  const isPending = isUpdating || isSaving

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ShipmentAttachmentFormInput>({
    resolver: zodResolver(shipmentAttachmentFormSchema),
  })

  const selectedCatalogId = watch('attachment_id')

  const openCreate = () => {
    setEditingItem(undefined)
    setSelectedFile(null)
    reset({ name: '', attachment_id: undefined })
    setDialogOpen(true)
  }

  const openEdit = (item: ShipmentAttachment) => {
    setEditingItem(item)
    setSelectedFile(null)
    reset({
      name: item.name,
      attachment_id: item.attachment_id,
    })
    setDialogOpen(true)
  }

  const closeDialog = () => {
    setDialogOpen(false)
    setEditingItem(undefined)
    setSelectedFile(null)
  }

  const onCatalogChange = (catalogId: number) => {
    const catalog = attachmentNames.find((n) => n.id === catalogId)
    if (catalog) {
      setValue('name', catalog.name_ar, { shouldValidate: true })
      setValue('attachment_id', catalogId, { shouldValidate: true })
    }
  }

  const onSubmit = async (data: ShipmentAttachmentFormInput) => {
    setIsSaving(true)
    try {
      if (editingItem) {
        await new Promise<void>((resolve, reject) => {
          updateItem(
            {
              id: editingItem.id,
              data: {
                name: buildShipmentAttachmentName(shipmentId, data.attachment_id),
                attachment_id: data.attachment_id,
              },
            },
            {
              onSuccess: () => resolve(),
              onError: (error) => reject(error),
            }
          )
        })
      } else {
        await ensureShipmentAttachmentRecord(shipmentId, data.attachment_id)
      }

      if (selectedFile) {
        await attachmentsApi.upload({
          model_type: 'Shipment',
          model_id: shipmentId,
          file: selectedFile,
          document_type: String(data.attachment_id),
        })
      }

      await queryClient.invalidateQueries({
        queryKey: shipmentAttachmentKeys.lists(shipmentId),
      })

      toast.success(editingItem ? 'تم تحديث المرفق بنجاح' : 'تم إضافة المرفق بنجاح')
      closeDialog()
    } catch (error) {
      toast.error(getErrorMessage(error, 'فشل حفظ المرفق'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = (item: ShipmentAttachment) => {
    if (confirm(`هل أنت متأكد من حذف المرفق "${item.name}"؟`)) {
      deleteItem(item.id)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">مرفقات الشحنة</h3>
        <button type="button" className="btn-primary btn-sm" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          إضافة مرفق
        </button>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">الاسم</th>
                <th className="table-header-cell">نوع المرفق</th>
                <th className="table-header-cell">ملف مرفق؟</th>
                <th className="table-header-cell">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-navy-700 mx-auto" />
                  </td>
                </tr>
              ) : isError ? (
                <EmptyState
                  title="تعذّر تحميل المرفقات"
                  description="حدث خطأ أثناء جلب المرفقات. حاول تحديث الصفحة."
                  icon={Paperclip}
                  colSpan={4}
                />
              ) : !items?.length ? (
                <EmptyState
                  title="لا توجد مرفقات"
                  description="أضف مرفقاً من فهرس أنواع المرفقات"
                  icon={Paperclip}
                  action={{ label: 'إضافة مرفق', onClick: openCreate }}
                  colSpan={4}
                />
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="table-row">
                    <td className="table-cell font-medium">
                      {item.attachment_name?.name_ar ?? item.name}
                    </td>
                    <td className="table-cell">
                      {item.attachment_name?.name_ar ?? '—'}
                      {item.attachment_name?.is_required && (
                        <span className="badge badge-warning mr-2 text-xs">مطلوب</span>
                      )}
                    </td>
                    <td className="table-cell">
                      {item.file ? (
                        <span className="badge badge-success">نعم</span>
                      ) : (
                        <span className="badge badge-secondary">لا</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        {item.file?.file_url && (
                          <a
                            href={item.file.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-ghost p-1.5 text-navy-700 hover:bg-navy-50 rounded-lg"
                            title="تحميل"
                          >
                            <Download className="h-4 w-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          className="btn-ghost p-1.5 text-navy-700 hover:bg-navy-50 rounded-lg"
                          onClick={() => openEdit(item)}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                          onClick={() => handleDelete(item)}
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
            <DialogTitle>{editingItem ? 'تعديل المرفق' : 'إضافة مرفق'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>نوع المرفق (من الفهرس) *</Label>
              <select
                value={selectedCatalogId ?? ''}
                onChange={(e) => onCatalogChange(Number(e.target.value))}
                className={selectClassName}
              >
                <option value="" disabled>
                  اختر نوع المرفق
                </option>
                {attachmentNames.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name_ar}
                    {n.is_required ? ' (مطلوب)' : ''}
                  </option>
                ))}
              </select>
              <input type="hidden" {...register('attachment_id', { valueAsNumber: true })} />
              {errors.attachment_id && (
                <p className="text-sm text-red-500">{errors.attachment_id.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>الاسم *</Label>
              <Input {...register('name')} placeholder="اسم المرفق" />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>رفع ملف (اختياري)</Label>
              <input
                type="file"
                className="w-full text-sm"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="flex gap-3 justify-end pt-2">
              <Button type="button" variant="outline" onClick={closeDialog}>
                إلغاء
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
                {editingItem ? 'حفظ التعديلات' : 'إضافة'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
