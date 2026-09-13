import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { ShipmentUpdateStatusSelect } from '@/features/shipment-update-statuses/components/ShipmentUpdateStatusSelect'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  useCreateShipmentUpdate,
  useShipmentUpdates,
  useUpdateShipmentUpdateRecord,
} from '../../hooks/useClearanceWorkflow'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface ShipmentUpdatesTabProps {
  shipmentId: number
}

export function ShipmentUpdatesTab({ shipmentId }: ShipmentUpdatesTabProps) {
  const [statusId, setStatusId] = useState<number | null>(null)
  const [updateText, setUpdateText] = useState('')
  const [internalNote, setInternalNote] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editText, setEditText] = useState('')

  const { data, isLoading } = useShipmentUpdates(shipmentId)
  const { mutate: create, isPending: creating } = useCreateShipmentUpdate(shipmentId)
  const { mutate: updateRecord, isPending: updating } =
    useUpdateShipmentUpdateRecord(shipmentId)
  const updates = getPaginatedItems(data)

  const handleCreate = () => {
    if (!statusId || !updateText.trim()) return
    create(
      {
        status_id: statusId,
        update_text: updateText.trim(),
        internal_note: internalNote.trim() || undefined,
      },
      {
        onSuccess: () => {
          setStatusId(null)
          setUpdateText('')
          setInternalNote('')
        },
      }
    )
  }

  return (
    <div className="space-y-6">
      <Can permission="shipment-updates.store">
        <div className="card p-6 space-y-3">
          <h2 className="font-semibold text-slate-800">{t('إضافة تحديث')}</h2>
          <div>
            <Label>{t('حالة التحديث')}</Label>
            <ShipmentUpdateStatusSelect value={statusId} onChange={setStatusId} />
          </div>
          <div>
            <Label>{t('نص التحديث (للعميل)')}</Label>
            <textarea
              className="input w-full mt-1 min-h-[80px]"
              value={updateText}
              onChange={(e) => setUpdateText(e.target.value)}
            />
          </div>
          <div>
            <Label>{t('ملاحظة داخلية')}</Label>
            <textarea
              className="input w-full mt-1 min-h-[60px]"
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
            />
          </div>
          <Button
            type="button"
            className="btn-primary"
            disabled={!statusId || !updateText.trim() || creating}
            onClick={handleCreate}
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            
            {t('إضافة')}
          </Button>
        </div>
      </Can>

      <div className="card p-6">
        <h2 className="font-semibold text-slate-800 mb-4">{t('سجل تحديثات الشحنة')}</h2>
        <div className="table-container">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">{t('الحالة')}</th>
                  <th className="table-header-cell">{t('النص')}</th>
                  <th className="table-header-cell">{t('ملاحظة داخلية')}</th>
                  <th className="table-header-cell">{t('بواسطة')}</th>
                  <th className="table-header-cell">{t('التاريخ')}</th>
                  <th className="table-header-cell w-24">{t('تعديل')}</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <TableSkeleton rows={4} cols={6} />
                ) : updates.length === 0 ? (
                <EmptyState title={t('لا توجد تحديثات في السجل')} description={t('أضف أول سجل زمني للشحنة')} />
                ) : (
                  updates.map((item) => (
                    <tr key={item.id} className="table-row">
                      <td className="table-cell">
                        <span
                          className="badge badge-secondary"
                          style={
                            item.status?.color
                              ? { backgroundColor: item.status.color, color: '#fff' }
                              : undefined
                          }
                        >
                          {item.status?.name_ar ?? `#${item.status_id}`}
                        </span>
                      </td>
                      <td className="table-cell">
                        {editingId === item.id ? (
                          <textarea
                            className="input w-full min-h-[60px]"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                          />
                        ) : (
                          item.update_text
                        )}
                      </td>
                      <td className="table-cell text-sm text-slate-500">
                        {item.internal_note ?? '—'}
                      </td>
                      <td className="table-cell text-sm">
                        {item.created_by_user?.name ?? '—'}
                      </td>
                      <td className="table-cell text-sm">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString(getDateLocale())
                          : '—'}
                      </td>
                      <td className="table-cell">
                        <Can permission="shipment-updates.update">
                          {editingId === item.id ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={updating}
                              onClick={() =>
                                updateRecord(
                                  { updateId: item.id, data: { update_text: editText } },
                                  { onSuccess: () => setEditingId(null) }
                                )
                              }
                            >
                              
                              {t('حفظ')}
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditingId(item.id)
                                setEditText(item.update_text)
                              }}
                            >
                              
                              {t('تعديل')}
                            </Button>
                          )}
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
