import { useEffect, useMemo } from 'react'
import { FileText, FileSpreadsheet, File, Loader2, Paperclip, Upload, X } from 'lucide-react'
import { useAttachmentNames } from '@/features/attachment-names/hooks/useAttachmentNames'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { FormSection } from '@/components/shared/FormSection'
import { EnglishNameCell } from '@/components/shared/EnglishNameCell'
import { cn } from '@/lib/utils'
import type { ShipmentAttachmentFile } from '../types/shipmentAttachmentFile.type'

interface ShipmentAttachmentsStepProps {
  attachmentFiles: ShipmentAttachmentFile[]
  onChange: (files: ShipmentAttachmentFile[]) => void
}

function getFilePreviewIcon(file: File) {
  const mime = file.type
  const name = file.name.toLowerCase()

  if (mime === 'application/pdf' || name.endsWith('.pdf')) return FileText
  if (
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    name.endsWith('.xls') ||
    name.endsWith('.xlsx')
  ) {
    return FileSpreadsheet
  }
  return File
}

function isImageFile(file: File) {
  return file.type.startsWith('image/')
}

function AttachmentFilePreview({ file }: { file: File }) {
  const previewUrl = useMemo(
    () => (isImageFile(file) ? URL.createObjectURL(file) : null),
    [file]
  )

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  if (previewUrl) {
    return (
      <img
        src={previewUrl}
        alt={file.name}
        className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
      />
    )
  }

  const Icon = getFilePreviewIcon(file)
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
      <Icon className="h-8 w-8 text-slate-500" />
    </div>
  )
}

export function ShipmentAttachmentsStep({
  attachmentFiles,
  onChange,
}: ShipmentAttachmentsStepProps) {
  const { data: namesData, isLoading, isError } = useAttachmentNames({
    status: 'active',
    per_page: 200,
  })
  const attachmentNames = getPaginatedItems(namesData)

  useEffect(() => {
    if (attachmentNames.length === 0 || attachmentFiles.length > 0) return

    onChange(
      attachmentNames.map((name) => ({
        attachment_name_id: name.id,
        file: null,
        attachmentName: {
          name_ar: name.name_ar,
          name_en: name.name_en,
          is_required: name.is_required,
        },
      }))
    )
  }, [attachmentNames, attachmentFiles.length, onChange])

  const handleFileChange = (attachmentNameId: number, file: File | null) => {
    onChange(
      attachmentFiles.map((item) =>
        item.attachment_name_id === attachmentNameId ? { ...item, file } : item
      )
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="py-8 text-center text-red-500">
        <p>حدث خطأ في تحميل أنواع المرفقات</p>
      </div>
    )
  }

  if (attachmentNames.length === 0) {
    return (
      <div className="py-8 text-center text-slate-500">
        <Paperclip className="mx-auto mb-3 h-10 w-10 text-slate-300" />
        <p>لا توجد أنواع مرفقات نشطة</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <FormSection
        title="مرفقات الشحنة"
        icon={Paperclip}
        description="ارفع الملفات المطلوبة حسب أنواع المرفقات المعرفة في النظام"
      />

      <div className="space-y-3">
        {attachmentFiles.map((item) => (
          <div
            key={item.attachment_name_id}
            className={cn(
              'card border p-4 space-y-3',
              item.attachmentName.is_required && !item.file
                ? 'border-amber-200 bg-amber-50/30'
                : 'border-slate-200'
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold text-navy-800">
                    {item.attachmentName.name_ar}
                  </h4>
                  {item.attachmentName.is_required && (
                    <span className="badge badge-warning text-xs">مطلوب</span>
                  )}
                </div>
                <EnglishNameCell value={item.attachmentName.name_en} />
              </div>

              {item.file && (
                <button
                  type="button"
                  onClick={() => handleFileChange(item.attachment_name_id, null)}
                  className="btn-ghost p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                  title="إزالة الملف"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {item.file ? (
                <div className="flex items-center gap-3">
                  <AttachmentFilePreview file={item.file} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{item.file.name}</p>
                    <p className="text-xs text-slate-400">
                      {(item.file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
              ) : (
                <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-white px-4 py-6 text-sm text-slate-500 transition-colors hover:border-navy-400 hover:bg-slate-50">
                  <Upload className="h-5 w-5" />
                  <span>اختر ملفاً للرفع</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) =>
                      handleFileChange(item.attachment_name_id, e.target.files?.[0] ?? null)
                    }
                  />
                </label>
              )}

              {item.file && (
                <label className="btn-secondary btn-sm cursor-pointer shrink-0">
                  <Upload className="h-4 w-4" />
                  تغيير الملف
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) =>
                      handleFileChange(item.attachment_name_id, e.target.files?.[0] ?? null)
                    }
                  />
                </label>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
