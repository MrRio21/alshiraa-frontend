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

interface ShipmentRequirementsTabProps {
  shipmentId: number
}

export function ShipmentRequirementsTab({ shipmentId }: ShipmentRequirementsTabProps) {
  const [documentTypeId, setDocumentTypeId] = useState<number | null>(null)
  const { data, isLoading } = useShipmentDocumentRequirements(shipmentId)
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
    <div className="space-y-4">
      <div className="card p-6">
        <h2 className="font-semibold text-slate-800 mb-1">متطلبات المستندات</h2>
        <p className="text-sm text-slate-500 mb-4">
          تؤثر على جاهزية النقل عند اكتمال المستندات المطلوبة
        </p>

        <Can permission="shipment-document-requirements.store">
          <div className="flex flex-wrap gap-2 items-end mb-4">
            <div className="flex-1 min-w-[200px]">
              <Label>نوع المستند</Label>
              <DocumentTypeSelect value={documentTypeId} onChange={setDocumentTypeId} />
            </div>
            <Button
              type="button"
              className="btn-primary"
              disabled={!documentTypeId || creating}
              onClick={handleAdd}
            >
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              إضافة
            </Button>
          </div>
        </Can>

        <div className="table-container">
          <div className="overflow-x-auto">
            <table className="w-full" dir="rtl">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">نوع المستند</th>
                  <th className="table-header-cell">مطلوب؟</th>
                  <th className="table-header-cell">الحالة</th>
                  <th className="table-header-cell">مراجع</th>
                  <th className="table-header-cell">ملاحظات</th>
                  <th className="table-header-cell w-28">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <TableSkeleton rows={3} cols={6} />
                ) : items.length === 0 ? (
                  <EmptyState title="لا متطلبات" description="أضف متطلب مستند" />
                ) : (
                  items.map((req) => (
                    <tr key={req.id} className="table-row">
                      <td className="table-cell">
                        {req.document_type?.name_ar ?? `#${req.document_type_id}`}
                      </td>
                      <td className="table-cell">{req.is_required ? 'نعم' : 'لا'}</td>
                      <td className="table-cell">
                        <Can
                          permission="shipment-document-requirements.update"
                          fallback={
                            <span className="badge badge-secondary">
                              {DOCUMENT_REQUIREMENT_STATUS_LABELS[req.status] ?? req.status}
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
                                {DOCUMENT_REQUIREMENT_STATUS_LABELS[s]}
                              </option>
                            ))}
                          </select>
                        </Can>
                      </td>
                      <td className="table-cell text-sm">
                        {req.reviewed_at
                          ? new Date(req.reviewed_at).toLocaleDateString('ar-SA')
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
                            <Trash2 className="w-4 h-4 text-red-500" />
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
      </div>
    </div>
  )
}
