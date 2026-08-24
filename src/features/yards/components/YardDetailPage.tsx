import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  Pencil,
  Trash2,
  Warehouse,
  Calendar,
  LayoutGrid,
  Plus,
  DollarSign,
  ClipboardList,
  History,
} from 'lucide-react'
import { useYard, useDeleteYard } from '../hooks/useYards'
import { useYardSlots, useDeleteYardSlot } from '../hooks/useYardSlots'
import { useYardEntries } from '@/features/yard-entries/hooks/useYardEntries'
import {
  ENTRY_STATUS_COLORS,
  ENTRY_STATUS_LABELS,
  ENTRY_TYPE_LABELS,
  getEntrySlot,
  type YardEntryStatus,
  type YardEntryType,
} from '@/features/yard-entries/types/yardEntry.type'
import { YardServiceRatesSection } from '@/features/yard-service-rates/components/YardServiceRatesSection'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { YardSlotModal } from './YardSlotModal'
import type { YardSlot } from '../types/yardSlot.type'
import {
  YARD_SLOT_STATUS_LABELS,
  YARD_SLOT_STATUS_COLORS,
} from '../types/yardSlot.type'

type YardTab = 'overview' | 'rates' | 'entries' | 'history'

function DetailCard({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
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
  const [tab, setTab] = useState<YardTab>('overview')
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

  const tabs: { id: YardTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'نظرة عامة', icon: <LayoutGrid className="h-4 w-4" /> },
    { id: 'rates', label: 'أسعار الخدمات', icon: <DollarSign className="h-4 w-4" /> },
    { id: 'entries', label: 'سجلات نشطة', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'history', label: 'السجل', icon: <History className="h-4 w-4" /> },
  ]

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
          <h1 className="text-xl font-bold text-slate-800">{yard.name ?? yard.name_ar}</h1>
          {yard.name_en && (
            <p className="text-slate-500 text-sm mt-0.5" dir="ltr">
              {yard.name_en}
            </p>
          )}
          <p className="text-slate-500 text-sm mt-0.5 font-mono" dir="ltr">
            {yard.code}
          </p>
          <span
            className={`inline-flex mt-2 text-xs font-medium px-2 py-0.5 rounded-full ${
              yard.is_active
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {yard.is_active ? 'نشط' : 'غير نشط'}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <Link to="/yards">
            <Button variant="outline">العودة للقائمة</Button>
          </Link>
          <Can permission="yards.update">
            <Link to={`/yards/${yard.id}/edit`}>
              <Button>
                <Pencil className="h-4 w-4 ml-2" />
                تعديل
              </Button>
            </Link>
          </Can>
          <Can permission="yards.destroy">
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
              ) : (
                <Trash2 className="h-4 w-4 ml-2" />
              )}
              حذف
            </Button>
          </Can>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md transition-colors ${
              tab === item.id
                ? 'bg-navy-700 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <DetailCard icon={<Warehouse className="h-5 w-5" />} title="البيانات الأساسية">
              <div className="space-y-3">
                <DetailRow label="المعرّف:" value={yard.id} />
                <DetailRow label="الرمز:" value={<span dir="ltr">{yard.code}</span>} />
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

            <DetailCard icon={<LayoutGrid className="h-5 w-5" />} title="الموقع والحالة">
              <div className="space-y-3">
                <DetailRow
                  label="المدينة:"
                  value={yard.city?.name_ar ?? yard.city?.name ?? '—'}
                />
                <DetailRow
                  label="الحالة:"
                  value={yard.is_active ? 'نشط' : 'غير نشط'}
                />
                <DetailRow
                  label="ملاحظات:"
                  value={yard.notes ?? <span className="text-slate-400">—</span>}
                />
              </div>
            </DetailCard>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-500">
            <Calendar className="h-4 w-4" />
            <span>تم الإنشاء: {new Date(yard.created_at).toLocaleDateString('ar-SA')}</span>
            <span>•</span>
            <span>آخر تحديث: {new Date(yard.updated_at).toLocaleDateString('ar-SA')}</span>
          </div>

          <YardSlotsSection yardId={yard.id} enabled />
        </div>
      )}

      {tab === 'rates' && (
        <YardServiceRatesSection yardId={yard.id} embedded enabled={tab === 'rates'} />
      )}

      {tab === 'entries' && (
        <YardEntriesTab yardId={yard.id} status="active" emptyLabel="لا توجد سجلات نشطة في هذه الساحة" />
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          <p className="text-sm text-slate-500">
            سجل الخروج — السجلات ذات الحالة «خرج» في هذه الساحة.
          </p>
          <YardEntriesTab
            yardId={yard.id}
            status="exited"
            emptyLabel="لا يوجد سجل خروج لهذه الساحة بعد"
          />
        </div>
      )}
    </div>
  )
}

function YardSlotsSection({ yardId, enabled }: { yardId: number; enabled: boolean }) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSlot, setEditingSlot] = useState<YardSlot | null>(null)

  const { data, isLoading } = useYardSlots(yardId, { per_page: 200 }, enabled)
  const { mutate: deleteSlot } = useDeleteYardSlot(yardId)
  const slots = getPaginatedItems(data)

  const occupied = slots.filter((s) => s.status === 'occupied').length

  const handleDelete = (slot: YardSlot) => {
    if (confirm(`هل أنت متأكد من حذف الموقع "${slot.slot_code}"؟`)) {
      deleteSlot(slot.id)
    }
  }

  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">مواقع الساحة</h2>
          <span className="text-xs bg-slate-200 text-slate-600 rounded-full px-2 py-0.5">
            {slots.length} · مشغول {occupied}
          </span>
        </div>
        <Can permission="yard-slots.store">
          <button
            type="button"
            className="btn-primary text-sm"
            onClick={() => {
              setEditingSlot(null)
              setModalOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            إضافة موقع
          </button>
        </Can>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
        </div>
      ) : slots.length === 0 ? (
        <div className="py-12 text-center text-slate-500">
          <LayoutGrid className="h-10 w-10 mx-auto mb-3 text-slate-300" />
          <p className="font-medium">لا توجد مواقع بعد</p>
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
                    {slot.slot_code}
                  </p>
                </div>
                <div className="flex justify-center">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${YARD_SLOT_STATUS_COLORS[slot.status]}`}
                  >
                    {YARD_SLOT_STATUS_LABELS[slot.status]}
                  </span>
                </div>
                <div className="absolute inset-0 bg-white/80 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                  <Can permission="yard-slots.update">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSlot(slot)
                        setModalOpen(true)
                      }}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                      title="تعديل"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </Can>
                  <Can permission="yard-slots.destroy">
                    <button
                      type="button"
                      onClick={() => handleDelete(slot)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                      title="حذف"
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

      {modalOpen && (
        <YardSlotModal
          yardId={yardId}
          slot={editingSlot}
          onClose={() => {
            setModalOpen(false)
            setEditingSlot(null)
          }}
        />
      )}
    </div>
  )
}

function YardEntriesTab({
  yardId,
  status,
  emptyLabel,
}: {
  yardId: number
  status: 'active' | 'exited'
  emptyLabel: string
}) {
  const { data, isLoading } = useYardEntries({ yard_id: yardId, status, per_page: 100 }, true)
  const entries = useMemo(() => getPaginatedItems(data), [data])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  if (entries.length === 0) {
    return <div className="card p-8 text-center text-slate-500">{emptyLabel}</div>
  }

  return (
    <div className="table-container">
      <table className="w-full" dir="rtl">
        <thead className="table-header">
          <tr>
            <th className="table-header-cell">المرجع</th>
            <th className="table-header-cell">النوع</th>
            <th className="table-header-cell">الموقع</th>
            <th className="table-header-cell">الشحنة</th>
            <th className="table-header-cell">الحالة</th>
            <th className="table-header-cell">التاريخ</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const slot = getEntrySlot(entry)
            return (
              <tr key={entry.id} className="table-row">
                <td className="table-cell">
                  <Link
                    to={`/yard-entries/${entry.id}`}
                    className="font-medium text-navy-700 hover:underline"
                    dir="ltr"
                  >
                    {entry.entry_number}
                  </Link>
                </td>
                <td className="table-cell">
                  {ENTRY_TYPE_LABELS[entry.entry_type as YardEntryType] ?? entry.entry_type}
                </td>
                <td className="table-cell font-mono text-sm" dir="ltr">
                  {slot?.slot_code ?? '—'}
                </td>
                <td className="table-cell">
                  {entry.shipment_id ? (
                    <Link
                      to={`/shipments/${entry.shipment_id}`}
                      className="text-navy-700 hover:underline"
                    >
                      {entry.shipment?.shipment_number ?? `#${entry.shipment_id}`}
                    </Link>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="table-cell">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      ENTRY_STATUS_COLORS[entry.status as YardEntryStatus] ?? ''
                    }`}
                  >
                    {ENTRY_STATUS_LABELS[entry.status as YardEntryStatus] ?? entry.status}
                  </span>
                </td>
                <td className="table-cell text-sm text-slate-600">
                  {entry.entered_at
                    ? new Date(entry.entered_at).toLocaleString('ar-SA')
                    : '—'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
