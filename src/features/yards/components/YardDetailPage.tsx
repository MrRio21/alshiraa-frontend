لهimport { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  Pencil,
  Trash2,
  Warehouse,
  MapPin,
  Calendar,
  LayoutGrid,
  Plus,
} from 'lucide-react'
import { useYard } from '../hooks/useYard'
import { useDeleteYard } from '../hooks/useDeleteYard'
import { useYardSlots } from '../hooks/useYardSlots'
import { useDeleteYardSlot } from '../hooks/useDeleteYardSlot'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { YardSlotModal } from './YardSlotModal'
import type { YardSlot } from '../types/yardSlot.type'
import {
  YARD_SLOT_STATUS_LABELS,
  YARD_SLOT_STATUS_COLORS,
} from '../types/yardSlot.type'

interface DetailCardProps {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}

function DetailCard({ icon, title, children }: DetailCardProps) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-4 text-navy-700">
        {icon}
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      {children}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left">{value ?? '—'}</span>
    </div>
  )
}

export function YardDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const yardId = id ? parseInt(id, 10) : 0
  const { data: yard, isLoading } = useYard(yardId)
  const { mutate: deleteYard, isPending: isDeleting } = useDeleteYard()

  const handleDelete = () => {
    if (!yard) return
    if (confirm(`هل أنت متأكد من حذف الساحة "${yard.name_ar}"؟`)) {
      deleteYard(yard.id, { onSuccess: () => navigate('/yards') })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!yard) {
    return <div className="p-8 text-center text-slate-500">الساحة غير موجودة</div>
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yards" className="hover:text-navy-700 transition-colors">
              الساحات
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>تفاصيل الساحة</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{yard.name_ar}</h1>
          {yard.name_en && (
            <p className="text-slate-500 text-sm mt-0.5" dir="ltr">
              {yard.name_en}
            </p>
          )}
          {yard.location && (
            <p className="text-slate-500 text-sm mt-0.5 flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {yard.location}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <Link to="/yards">
            <Button variant="outline">العودة للقائمة</Button>
          </Link>
          <Link to={`/yards/${yard.id}/edit`}>
            <Button>
              <Pencil className="h-4 w-4 ml-2" />
              تعديل
            </Button>
          </Link>
          <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin ml-2" />
            ) : (
              <Trash2 className="h-4 w-4 ml-2" />
            )}
            حذف
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <DetailCard icon={<Warehouse className="h-5 w-5" />} title="البيانات الأساسية">
          <div className="space-y-3">
            <DetailRow label="المعرّف:" value={yard.id} />
            <DetailRow label="الاسم بالعربية:" value={yard.name_ar} />
            <DetailRow
              label="الاسم بالإنجليزية:"
              value={
                yard.name_en ? (
                  <span dir="ltr">{yard.name_en}</span>
                ) : (
                  <span className="text-slate-400">—</span>
                )
              }
            />
          </div>
        </DetailCard>

        <DetailCard icon={<LayoutGrid className="h-5 w-5" />} title="السعة والموقع">
          <div className="space-y-3">
            <DetailRow
              label="السعة الكلية:"
              value={
                <span className="text-navy-700 font-bold">{yard.capacity} موقع</span>
              }
            />
            <DetailRow
              label="الموقع:"
              value={yard.location ?? <span className="text-slate-400">—</span>}
            />
          </div>
        </DetailCard>
      </div>

      <div className="flex items-center gap-3 text-sm text-slate-500 pb-4">
        <Calendar className="h-4 w-4" />
        <span>تم الإنشاء: {new Date(yard.created_at).toLocaleDateString('ar-SA')}</span>
        <span>•</span>
        <span>آخر تحديث: {new Date(yard.updated_at).toLocaleDateString('ar-SA')}</span>
      </div>

      <YardSlotsSection yardId={yard.id} />
    </div>
  )
}

function YardSlotsSection({ yardId }: { yardId: number }) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSlot, setEditingSlot] = useState<YardSlot | null>(null)

  const { data, isLoading } = useYardSlots(yardId, { per_page: 200 })
  const { mutate: deleteSlot } = useDeleteYardSlot(yardId)
  const slots = getPaginatedItems(data)

  const handleDelete = (slot: YardSlot) => {
    if (confirm(`هل أنت متأكد من حذف الموقع "${slot.slot_number}"؟`)) {
      deleteSlot(slot.id)
    }
  }

  const openCreate = () => {
    setEditingSlot(null)
    setModalOpen(true)
  }

  const openEdit = (slot: YardSlot) => {
    setEditingSlot(slot)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingSlot(null)
  }

  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">مواقع الساحة</h2>
          <span className="text-xs bg-slate-200 text-slate-600 rounded-full px-2 py-0.5">
            {slots.length}
          </span>
        </div>
        <button type="button" className="btn-primary text-sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          إضافة موقع
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
        </div>
      ) : slots.length === 0 ? (
        <div className="py-12 text-center text-slate-500">
          <LayoutGrid className="h-10 w-10 mx-auto mb-3 text-slate-300" />
          <p className="font-medium">لا توجد مواقع بعد</p>
          <p className="text-sm mt-1">أضف مواقع لهذه الساحة للبدء</p>
        </div>
      ) : (
        <div className="p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {slots.map((slot) => (
              <div
                key={slot.id}
                className="relative group border border-slate-200 rounded-lg p-3 hover:border-navy-300 hover:shadow-sm transition-all"
              >
                <div className="text-center mb-2">
                  <p className="font-mono font-semibold text-slate-800 text-sm" dir="ltr">
                    {slot.slot_number}
                  </p>
                  {slot.zone && (
                    <p className="text-xs text-slate-500 mt-0.5" dir="ltr">
                      Zone {slot.zone}
                      {slot.row != null && slot.column != null
                        ? ` · R${slot.row}C${slot.column}`
                        : ''}
                    </p>
                  )}
                </div>
                <div className="flex justify-center">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${YARD_SLOT_STATUS_COLORS[slot.status]}`}
                  >
                    {YARD_SLOT_STATUS_LABELS[slot.status]}
                  </span>
                </div>
                <div className="absolute inset-0 bg-white/80 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(slot)}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                    title="تعديل"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(slot)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    title="حذف"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {modalOpen && (
        <YardSlotModal yardId={yardId} slot={editingSlot} onClose={closeModal} />
      )}
    </div>
  )
}
