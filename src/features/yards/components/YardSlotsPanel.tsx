import { useState } from 'react'
import { Eye, Loader2, Pencil, Plus, Trash2, LayoutGrid } from 'lucide-react'
import { useYardSlots, useDeleteYardSlot } from '../hooks/useYardSlots'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Can } from '@/components/shared/Can'
import { YardSlotModal } from './YardSlotModal'
import type { YardSlot, YardSlotStatus } from '../types/yardSlot.type'
import {
  YARD_SLOT_STATUSES,
  YARD_SLOT_STATUS_LABELS,
  YARD_SLOT_STATUS_COLORS,
  getSlotLayoutLabel,
} from '../types/yardSlot.type'
import { Pagination } from '@/components/shared/Pagination'
import { t } from '@/i18n/t'

interface YardSlotsPanelProps {
  yardId: number
  enabled?: boolean
}

export function YardSlotsPanel({ yardId, enabled = true }: YardSlotsPanelProps) {
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view' | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<YardSlot | null>(null)

  const { data, isLoading } = useYardSlots(
    yardId,
    {
      page,
      per_page: 24,
      status: statusFilter || undefined,
    },
    enabled
  )
  const { mutate: deleteSlot } = useDeleteYardSlot(yardId)
  const slots = getPaginatedItems(data)

  const handleDelete = (slot: YardSlot) => {
    if (confirm(`هل أنت متأكد من حذف موقع التخزين "${slot.slot_code}"؟`)) {
      deleteSlot(slot.id)
    }
  }

  const openModal = (mode: 'create' | 'edit' | 'view', slot: YardSlot | null = null) => {
    setSelectedSlot(slot)
    setModalMode(mode)
  }

  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-4 py-4 sm:px-6 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex min-w-0 items-center gap-2">
          <LayoutGrid className="h-5 w-5 shrink-0 text-navy-700" />
          <h2 className="font-semibold text-slate-800">{t('أماكن الساحة')}</h2>
          <span className="text-xs bg-slate-200 text-slate-600 rounded-full px-2 py-0.5">
            {data?.meta?.total ?? slots.length}
          </span>
        </div>
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
          <select
            className="h-9 w-full min-w-0 rounded-md border bg-background px-3 py-2 text-sm sm:w-auto"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="">{t('كل الحالات')}</option>
            {YARD_SLOT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(YARD_SLOT_STATUS_LABELS[status])}
              </option>
            ))}
          </select>
          <Can permission="yard-slots.store">
            <button
              type="button"
              className="btn-primary w-full text-sm sm:w-auto"
              onClick={() => openModal('create')}
            >
              <Plus className="h-4 w-4" />
              
              {t('إضافة موقع')}
            </button>
          </Can>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
        </div>
      ) : slots.length === 0 ? (
        <div className="py-12 text-center text-slate-500">
          <LayoutGrid className="h-10 w-10 mx-auto mb-3 text-slate-300" />
          <p className="font-medium">{t('لا توجد مواقع بعد')}</p>
        </div>
      ) : (
        <div className="p-4 sm:p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {slots.map((slot) => (
              <div
                key={slot.id}
                className="relative group border border-slate-200 rounded-lg p-3 hover:border-navy-300 hover:shadow-sm transition-all"
              >
                <button
                  type="button"
                  onClick={() => openModal('view', slot)}
                  className="w-full text-center mb-2"
                >
                  <p className="break-all font-mono font-semibold text-slate-800 text-sm" dir="ltr">
                    {slot.slot_code}
                  </p>
                  {getSlotLayoutLabel(slot) && (
                    <p className="text-[11px] text-slate-400 mt-0.5">{getSlotLayoutLabel(slot)}</p>
                  )}
                </button>
                <div className="flex justify-center">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      YARD_SLOT_STATUS_COLORS[slot.status as YardSlotStatus]
                    }`}
                  >
                    {t(YARD_SLOT_STATUS_LABELS[slot.status as YardSlotStatus]) ?? slot.status}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-center gap-1 md:absolute md:inset-0 md:mt-0 md:rounded-lg md:bg-white/85 md:opacity-0 md:transition-opacity md:group-hover:opacity-100">
                  <Can permission="yard-slots.show">
                    <button
                      type="button"
                      onClick={() => openModal('view', slot)}
                      className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                      title={t('عرض')}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </Can>
                  <Can permission="yard-slots.update">
                    <button
                      type="button"
                      onClick={() => openModal('edit', slot)}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                      title={t('تعديل')}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </Can>
                  <Can permission="yard-slots.destroy">
                    <button
                      type="button"
                      onClick={() => handleDelete(slot)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                      title={t('حذف')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </Can>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isLoading && slots.length > 0 && (
        <div className="px-6 pb-4">
          <Pagination meta={data?.meta} onPageChange={setPage} />
        </div>
      )}

      {modalMode && (
        <YardSlotModal
          yardId={yardId}
          slot={selectedSlot}
          mode={modalMode}
          onClose={() => {
            setModalMode(null)
            setSelectedSlot(null)
          }}
        />
      )}
    </div>
  )
}
