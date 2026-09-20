import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useDocumentTypes } from '@/features/document-types/hooks/useDocumentTypes'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useShipmentDocuments } from '../../hooks/useClearanceWorkflow'
import { ENTRY_DOCUMENT_SLOTS, findEntryDocument, findEntryDocumentType } from '../../utils/entryDocuments'
import { EntryDocumentSlot } from './EntryDocumentSlot'
import { t } from '@/i18n/t'

interface EntryDocumentsCardProps {
  shipmentId: number
  canWrite: boolean
}

/**
 * Entry file slots: preliminary bayan first, then bill of lading.
 */
export function EntryDocumentsCard({ shipmentId, canWrite }: EntryDocumentsCardProps) {
  const { data, isLoading } = useShipmentDocuments(shipmentId)
  const { data: typesData, isLoading: typesLoading } = useDocumentTypes({
    per_page: 100,
    status: 'active',
  })
  const documents = getPaginatedItems(data)
  const types = getPaginatedItems(typesData)

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-xs)]">
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-800">{t('مستندات الإدخال')}</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          {t('ارفق البيان المبدئي والبوليصة من هنا.')}
        </p>
      </div>
      <div className="space-y-4 px-4 pb-4 pt-3">
        <Can
          permission="documents.index"
          fallback={<p className="py-4 text-sm text-slate-500">{t('لا تملك صلاحية عرض المستندات.')}</p>}
        >
          {isLoading || typesLoading ? (
            <div className="py-4">
              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            </div>
          ) : (
            ENTRY_DOCUMENT_SLOTS.map((slot) => {
              const catalogType = findEntryDocumentType(types, slot.kind)
              const document = findEntryDocument(documents, slot.kind)
              const documentTypeId = document?.document_type_id ?? catalogType?.id ?? null
              const typeMissing = !catalogType && !document?.document_type_id
              return (
                <EntryDocumentSlot
                  key={slot.kind}
                  shipmentId={shipmentId}
                  kind={slot.kind}
                  title={t(slot.title)}
                  description={t(slot.description)}
                  canWrite={canWrite}
                  document={document}
                  documentTypeId={documentTypeId}
                  typeMissing={typeMissing}
                  compact
                />
              )
            })
          )}
        </Can>
        {!canWrite && (
          <p className="text-xs text-slate-500">
            {t('للإرفاق يجب أن تكون معيّناً على المعاملة وأن تملك صلاحية رفع المستندات.')}
          </p>
        )}
      </div>
    </section>
  )
}
