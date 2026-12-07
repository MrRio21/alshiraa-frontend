import { useState } from 'react'
import { Loader2, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/store/authStore'
import { getDateLocale } from '@/i18n/locale'
import { t } from '@/i18n/t'
import {
  useClientAttachments,
  useDeleteClientAttachment,
  useUploadClientAttachment,
} from '../hooks/useClientAttachments'
import type { ClientAttachment } from '../types/clientAttachment.type'
import { isClientAuthUser } from '@/features/transport/utils/shipmentInvoiceAccess'
import {
  CLIENT_ATTACHMENT_MAX_BYTES,
  canDestroyClientAttachments,
  canStoreClientAttachments,
  isHttpErrorStatus,
  normalizeClientAttachment,
} from '../utils/clientAttachments'
import { OpenClientAttachmentButton } from './OpenClientAttachmentButton'

interface ClientAttachmentsSectionProps {
  clientId: number | null | undefined
  /** When set, list/file use GET /shipments/{id}/client-attachments (no client-endpoint fallback). */
  shipmentId?: number
  /** Upload/delete UI for client details/edit. */
  allowManage?: boolean
  /** Compact title + view/download rows for shipment workspaces. */
  compact?: boolean
  initialAttachments?: ClientAttachment[] | null
}

export function ClientAttachmentsSection({
  clientId,
  shipmentId,
  allowManage = false,
  compact = false,
  initialAttachments,
}: ClientAttachmentsSectionProps) {
  const user = useAuthStore((state) => state.user)
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)
  const resolvedClientId = clientId && clientId > 0 ? clientId : 0
  const canView = Boolean(user) && !isClientAuthUser(user)
  const canUpload = allowManage && canStoreClientAttachments(user, hasAnyPermission)
  const canDelete = allowManage && canDestroyClientAttachments(user, hasAnyPermission)

  const { data, isLoading, error } = useClientAttachments(resolvedClientId, {
    enabled: canView && resolvedClientId > 0,
    shipmentId,
    skipGlobalErrorHandler: compact || Boolean(shipmentId),
  })

  const { mutate: upload, isPending: uploading } = useUploadClientAttachment(resolvedClientId)
  const { mutate: remove, isPending: deleting } = useDeleteClientAttachment(resolvedClientId)

  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  if (!canView || resolvedClientId <= 0) return null

  const fetched = data ?? []
  const source = fetched.length > 0 ? fetched : initialAttachments ?? []
  if (error && isHttpErrorStatus(error, 403) && source.length === 0 && !canUpload) return null

  const attachments = source.map(normalizeClientAttachment)

  const submitUpload = () => {
    setLocalError(null)
    const trimmed = title.trim()
    if (!trimmed) {
      setLocalError(t('أدخل عنوان المرفق'))
      return
    }
    if (!file) {
      setLocalError(t('اختر ملفاً للرفع'))
      return
    }
    if (file.size > CLIENT_ATTACHMENT_MAX_BYTES) {
      setLocalError(t('حجم الملف يتجاوز الحد الأقصى 20 ميجابايت'))
      return
    }
    upload(
      { title: trimmed, file },
      {
        onSuccess: () => {
          setTitle('')
          setFile(null)
        },
      }
    )
  }

  return (
    <section className={`card ${compact ? 'space-y-1.5 p-3' : 'space-y-3 p-4'}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className={`font-semibold text-slate-800 ${compact ? 'text-sm' : 'text-base'}`}>
          {t('مرفقات العميل')}
        </h2>
        {!compact && canUpload ? (
          <span className="text-[11px] text-slate-500">{t('مستندات دائمة للعميل — ليست مستندات شحنة')}</span>
        ) : null}
      </div>

      {error && !isHttpErrorStatus(error, 403) ? (
        <p className="text-xs text-red-600">{t('تعذر تحميل المرفقات')}</p>
      ) : isLoading && attachments.length === 0 ? (
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
      ) : attachments.length === 0 ? (
        <p className="text-xs text-slate-500">{t('لا توجد مرفقات')}</p>
      ) : compact ? (
        <ul className="divide-y divide-slate-100">
          {attachments.map((item) => (
            <li key={item.id} className="flex min-w-0 items-center justify-between gap-2 py-1.5">
              <span className="min-w-0 truncate text-sm text-slate-800" title={item.title}>
                {item.title}
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <OpenClientAttachmentButton
                  clientId={resolvedClientId}
                  shipmentId={shipmentId}
                  attachmentId={item.id}
                  filename={item.originalFilename}
                >
                  {t('عرض')}
                </OpenClientAttachmentButton>
                <OpenClientAttachmentButton
                  clientId={resolvedClientId}
                  shipmentId={shipmentId}
                  attachmentId={item.id}
                  filename={item.originalFilename}
                  mode="download"
                  className="text-[11px] font-medium text-slate-600 hover:underline disabled:opacity-50"
                >
                  {t('تنزيل')}
                </OpenClientAttachmentButton>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="py-1.5 pe-3 text-start font-medium">{t('العنوان')}</th>
                <th className="py-1.5 pe-3 text-start font-medium">{t('اسم الملف')}</th>
                <th className="py-1.5 pe-3 text-start font-medium">{t('رفع بواسطة')}</th>
                <th className="py-1.5 pe-3 text-start font-medium">{t('التاريخ')}</th>
                <th className="py-1.5 text-end font-medium">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {attachments.map((item) => (
                <tr key={item.id} className="border-b border-slate-50 last:border-0">
                  <td className="py-1.5 pe-3 font-medium text-slate-800">{item.title}</td>
                  <td className="max-w-[12rem] truncate py-1.5 pe-3 text-slate-600" title={item.originalFilename}>
                    {item.originalFilename}
                  </td>
                  <td className="py-1.5 pe-3 text-slate-600">{item.uploadedBy}</td>
                  <td className="py-1.5 pe-3 text-slate-600">
                    {item.createdAt
                      ? new Date(item.createdAt).toLocaleDateString(getDateLocale())
                      : '—'}
                  </td>
                  <td className="py-1.5">
                    <div className="flex items-center justify-end gap-2">
                      <OpenClientAttachmentButton
                        clientId={resolvedClientId}
                        shipmentId={shipmentId}
                        attachmentId={item.id}
                        filename={item.originalFilename}
                      >
                        {t('عرض')}
                      </OpenClientAttachmentButton>
                      <OpenClientAttachmentButton
                        clientId={resolvedClientId}
                        shipmentId={shipmentId}
                        attachmentId={item.id}
                        filename={item.originalFilename}
                        mode="download"
                        className="text-[11px] font-medium text-slate-600 hover:underline disabled:opacity-50"
                      >
                        {t('تنزيل')}
                      </OpenClientAttachmentButton>
                      {canDelete ? (
                        <button
                          type="button"
                          className="text-red-600 hover:text-red-700 disabled:opacity-50"
                          disabled={deleting}
                          title={t('حذف')}
                          onClick={() => {
                            if (confirm(`حذف المرفق "${item.title}"؟`)) {
                              remove(item.id)
                            }
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canUpload ? (
        <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <div className="space-y-1">
            <Label htmlFor="client-attachment-title">{t('العنوان')}</Label>
            <Input
              id="client-attachment-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('التفويض / السجل التجاري / الهوية')}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="client-attachment-file">{t('الملف')}</Label>
            <input
              id="client-attachment-file"
              type="file"
              className="input w-full max-w-full min-w-0"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <Button type="button" className="btn-primary h-9" disabled={uploading} onClick={submitUpload}>
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {t('رفع')}
          </Button>
          {localError ? <p className="text-xs text-red-600 sm:col-span-3">{localError}</p> : null}
        </div>
      ) : null}
    </section>
  )
}
