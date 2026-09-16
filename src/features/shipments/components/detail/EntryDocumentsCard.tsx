import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useDocumentTypes } from '@/features/document-types/hooks/useDocumentTypes'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useShipmentDocuments } from '../../hooks/useClearanceWorkflow'
import { findEntryDocument, findEntryDocumentType } from '../../utils/entryDocuments'
import { EntryDocumentSlot } from './EntryDocumentSlot'
import { t } from '@/i18n/t'

interface EntryDocumentsCardProps {
  shipmentId: number
  canWrite: boolean
}

const BL_TITLE = 'البوليصة'
const BL_DESCRIPTION = 'ارفق بوليصة الشحن أو AWB.'

/**
 * Shows only the bill of lading (البوليصة) to the entry employee. The
 * preliminary bayan is attached inline next to its number/status in
 * MyEntryShipmentWorkspacePage, and other document types are intentionally
 * hidden here to keep this view focused.
 */
export function EntryDocumentsCard({ shipmentId, canWrite }: EntryDocumentsCardProps) {
  const { data, isLoading } = useShipmentDocuments(shipmentId)
  const { data: typesData, isLoading: typesLoading } = useDocumentTypes({
    per_page: 100,
    status: 'active',
  })
  const documents = getPaginatedItems(data)
  const types = getPaginatedItems(typesData)

  const catalogType = findEntryDocumentType(types, 'bl')
  const document = findEntryDocument(documents, 'bl')
  const documentTypeId = document?.document_type_id ?? catalogType?.id ?? null
  const typeMissing = !catalogType && !document?.document_type_id

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-xs)]">
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-800">{t('مستندات الإدخال')}</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          
          {t('ارفق البوليصة من هنا.')}
        </p>
      </div>
      <div className="px-4 pb-4">
        <Can
          permission="documents.index"
          fallback={<p className="py-4 text-sm text-slate-500">{t('لا تملك صلاحية عرض المستندات.')}</p>}
        >
          {isLoading || typesLoading ? (
            <div className="py-4">
              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            </div>
          ) : (
            <EntryDocumentSlot
              shipmentId={shipmentId}
              kind="bl"
              title={t(BL_TITLE)}
              description={t(BL_DESCRIPTION)}
              canWrite={canWrite}
              document={document}
              documentTypeId={documentTypeId}
              typeMissing={typeMissing}
              compact
            />
          )}
        </Can>
      </div>
    </section>
  )
}
