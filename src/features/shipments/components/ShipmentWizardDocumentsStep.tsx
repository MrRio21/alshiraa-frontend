import { useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Paperclip, Trash2 } from 'lucide-react'
import { DocumentTypeSelect } from '@/features/document-types/components/DocumentTypeSelect'
import { useDocumentTypes } from '@/features/document-types/hooks/useDocumentTypes'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  newWizardDocumentLocalId,
  restoreReplacedWizardDocument,
  validateWizardDocumentFile,
  type WizardDocumentSlot,
} from '../utils/wizardDocuments'
import { SHIPMENT_DOCUMENT_MAX_BYTES } from '../utils/clearanceWorkflowLabels'
import { t } from '@/i18n/t'

interface ShipmentWizardDocumentsStepProps {
  slots: WizardDocumentSlot[]
  onChange: (slots: WizardDocumentSlot[]) => void
  disabled?: boolean
  onRemoveUploaded?: (slot: WizardDocumentSlot) => Promise<void> | void
}

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export type { WizardDocumentSlot } from '../utils/wizardDocuments'

export function ShipmentWizardDocumentsStep({
  slots,
  onChange,
  disabled = false,
  onRemoveUploaded,
}: ShipmentWizardDocumentsStepProps) {
  const [typeId, setTypeId] = useState<number | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isClientVisible, setIsClientVisible] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const { data: documentTypesData } = useDocumentTypes({ per_page: 100, status: 'active' })
  const documentTypes = getPaginatedItems(documentTypesData)

  const addSlot = () => {
    setLocalError(null)
    if (!typeId) {
      setLocalError(t('نوع المستند مطلوب لكل ملف'))
      return
    }
    if (!file) {
      setLocalError(t('اختر ملفاً قبل الإضافة'))
      return
    }
    const sizeError = validateWizardDocumentFile(file)
    if (sizeError) {
      setLocalError(sizeError)
      return
    }
    const type = documentTypes.find((item) => item.id === typeId)

    onChange([
      ...slots,
      {
        localId: newWizardDocumentLocalId(),
        document_type_id: typeId,
        typeName: type?.name_ar ?? `نوع #${typeId}`,
        file,
        fileName: file.name,
        originalFileName: file.name,
        is_client_visible: isClientVisible,
        status: 'pending',
      },
    ])
    setTypeId(null)
    setFile(null)
    setIsClientVisible(false)
  }

  const replaceFile = (index: number, nextFile: File | null) => {
    if (!nextFile) return
    const sizeError = validateWizardDocumentFile(nextFile)
    if (sizeError) {
      setLocalError(sizeError)
      return
    }
    const current = slots[index]
    const next = [...slots]
    next[index] = {
      ...current,
      file: nextFile,
      fileName: nextFile.name,
      originalFileName: current.originalFileName ?? current.fileName,
      status: 'pending',
      error: null,
      replacesUploadedId: current.uploadedId ?? current.replacesUploadedId,
      uploadedId: undefined,
    }
    onChange(next)
  }

  const removeSlot = async (index: number) => {
    const slot = slots[index]
    if (slot.replacesUploadedId && slot.status !== 'uploaded') {
      const next = [...slots]
      next[index] = restoreReplacedWizardDocument(slot)
      onChange(next)
      return
    }
    if (slot.status === 'uploaded' && slot.uploadedId && onRemoveUploaded) {
      await onRemoveUploaded(slot)
    }
    onChange(slots.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
      </p>
      <p className="text-xs text-slate-400">
        
        {t('الحد الأقصى لحجم الملف 20 ميجابايت')}  
      </p>

      {!disabled && (
        <div className="card border border-slate-200 p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>{t('نوع المستند *')}</Label>
              <DocumentTypeSelect value={typeId} onChange={setTypeId} allowEmpty />
            </div>
            <div className="space-y-1">
              <Label>{t('الملف *')}</Label>
              <input
                type="file"
                className="input w-full max-w-full py-1.5 text-sm"
                onChange={(e) => {
                  const next = e.target.files?.[0] ?? null
                  setFile(next)
                  setLocalError(next ? validateWizardDocumentFile(next) : null)
                }}
              />
              {file && (
                <p className="text-xs text-slate-500">
                  {file.name} — {formatBytes(file.size)} / {formatBytes(SHIPMENT_DOCUMENT_MAX_BYTES)}
                </p>
              )}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={isClientVisible}
              onChange={(e) => setIsClientVisible(e.target.checked)}
            />
            
            {t('ظاهر للعميل')}
          </label>
          {localError && <p className="text-sm text-red-500">{localError}</p>}
          <Button type="button" className="btn-secondary w-full sm:w-auto" onClick={addSlot}>
            
            {t('إضافة المستند')}
          </Button>
        </div>
      )}

      {slots.length === 0 ? (
        <p className="text-sm text-slate-500">{t('لا توجد مستندات مرفقة')}</p>
      ) : (
        <div className="space-y-3">
          {slots.map((slot, index) => (
            <div
              key={slot.localId}
              className="card flex flex-wrap items-start gap-3 border border-slate-200 p-3 sm:items-center"
            >
              <Paperclip className="h-4 w-4 shrink-0 text-navy-700" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="break-words text-sm font-medium text-slate-700">{slot.typeName}</p>
                <p className="break-all text-xs text-slate-500" dir="ltr">
                  {slot.fileName || slot.file?.name || '—'}
                </p>
                <p className="text-xs text-slate-400">
                  
                  {t('ظاهر للعميل:')} {slot.is_client_visible ? t('نعم') : t('لا')}
                </p>
                {slot.replacesUploadedId && slot.status !== 'uploaded' && (
                  <p className="text-xs text-amber-700">
                    
                    {t('سيتم حذف المستند السابق فقط بعد نجاح رفع الملف الجديد.')}
                  </p>
                )}
                {slot.status === 'uploading' && (
                  <p className="text-xs text-navy-700 flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    
                    {t('جارٍ الرفع…')}
                  </p>
                )}
                {slot.status === 'uploaded' && (
                  <p className="text-xs text-green-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    
                    {t('تم الرفع')}
                  </p>
                )}
                {slot.status === 'failed' && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {slot.error || t('فشل الرفع')}
                  </p>
                )}
                {!disabled && (
                  <input
                    type="file"
                    className="mt-1 max-w-full text-xs"
                    onChange={(e) => replaceFile(index, e.target.files?.[0] ?? null)}
                  />
                )}
              </div>
              {!disabled && (
                <button
                  type="button"
                  className="btn-ghost btn-sm text-red-600"
                  onClick={() => void removeSlot(index)}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
