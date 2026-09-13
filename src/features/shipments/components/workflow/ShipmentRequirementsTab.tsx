import { useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { DocumentTypeSelect } from '@/features/document-types/components/DocumentTypeSelect'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  useCreateDocumentRequirement,
  useDeleteDocumentRequirement,
  useShipmentDocumentRequirements,
  useUpdateDocumentRequirement,
} from '../../hooks/useClearanceWorkflow'
import {
  DOCUMENT_REQUIREMENT_STATUS_LABELS,
  DOCUMENT_REQUIREMENT_STATUSES,
} from '../../utils/clearanceWorkflowLabels'
import type { DocumentRequirementStatus } from '../../types/clearanceWorkflow.type'
import { DetailPanel } from '../detail/DetailLayout'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface ShipmentRequirementsTabProps {
  shipmentId: number
  enabled?: boolean
}

export function ShipmentRequirementsTab({
  shipmentId,
  enabled = true,
}: ShipmentRequirementsTabProps) {
  const [documentTypeId, setDocumentTypeId] = useState<number | null>(null)
  const { data, isLoading } = useShipmentDocumentRequirements(shipmentId, enabled)
  const { mutate: create, isPending: creating } = useCreateDocumentRequirement(shipmentId)
  const { mutate: update } = useUpdateDocumentRequirement(shipmentId)
  const { mutate: remove } = useDeleteDocumentRequirement(shipmentId)
  const items = getPaginatedItems(data)

  const handleAdd = () => {
    if (!documentTypeId) return
    create(
      { document_type_id: documentTypeId, is_required: true },
      { onSuccess: () => setDocumentTypeId(null) }
    )
  }

  return (
    <DetailPanel
      title={t('متطلبات المستندات')}
      description={`مستندات الشحنة #${shipmentId} — تؤثر على جاهزية النقل عند اكتمال المطلوب`}
    >
      <Can permission="shipment-document-requirements.store">
        <div className="mb-4 flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1">
            <Label>{t('نوع المستند')}</Label>
            <DocumentTypeSelect value={documentTypeId} onChange={setDocumentTypeId} />
          </div>
          <Button
            type="button"
            className="btn-primary w-full sm:w-auto"
            disabled={!documentTypeId || creating}
            onClick={handleAdd}
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            
            {t('إضافة')}
          </Button>
        </div>
      </Can>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('نوع المستند')}</th>
                <th className="table-header-cell">{t('مطلوب؟')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell">{t('مراجع')}</th>
                <th className="table-header-cell">{t('ملاحظات')}</th>
                <th className="table-header-cell w-28">{t('إجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={3} cols={6} />
              ) : items.length === 0 ? (
                <EmptyState title={t('لا متطلبات')} description={t('أضف متطلب مستند لهذه الشحنة')} />
              ) : (
                items.map((req) => (
                  <tr key={req.id} className="table-row">
                    <td className="table-cell">
                      {req.document_type?.name_ar ?? `#${req.document_type_id}`}
                    </td>
                    <td className="table-cell">{req.is_required ? t('نعم') : t('لا')}</td>
                    <td className="table-cell">
                      <Can
                        permission="shipment-document-requirements.update"
                        fallback={
                          <span className="badge badge-secondary">
                            {t(DOCUMENT_REQUIREMENT_STATUS_LABELS[req.status]) ?? req.status}
                          </span>
                        }
                      >
                        <select
                          className="input input-sm"
                          value={req.status}
                          onChange={(e) =>
                            update({
                              requirementId: req.id,
                              data: {
                                status: e.target.value as DocumentRequirementStatus,
                              },
                            })
                          }
                        >
                          {DOCUMENT_REQUIREMENT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {t(DOCUMENT_REQUIREMENT_STATUS_LABELS[s])}
                            </option>
                          ))}
                        </select>
                      </Can>
                    </td>
                    <td className="table-cell text-sm">
                      {req.reviewed_at
                        ? new Date(req.reviewed_at).toLocaleDateString(getDateLocale())
                        : '—'}
                    </td>
                    <td className="table-cell text-sm">{req.notes ?? '—'}</td>
                    <td className="table-cell">
                      <Can permission="shipment-document-requirements.destroy">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => remove(req.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </Can>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DetailPanel>
  )
}
