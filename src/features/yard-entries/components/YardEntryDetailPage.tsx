import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  Pencil,
  Trash2,
  Calendar,
  Package,
  LogOut,
  LogIn,
  ClipboardList,
} from 'lucide-react'
import { useYardEntry, useDeleteYardEntry } from '../hooks/useYardEntries'
import { useDeleteYardExit } from '../hooks/useYardExits'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { YardExitInvoiceActions } from '@/features/finance/components/YardExitInvoiceActions'
import {
  ENTRY_TYPE_LABELS,
  ENTRY_STATUS_LABELS,
  ENTRY_STATUS_COLORS,
  getEntrySlot,
  type YardEntryStatus,
  type YardEntryType,
} from '../types/yardEntry.type'
import { YARD_SLOT_STATUS_LABELS, YARD_SLOT_STATUS_COLORS } from '@/features/yards/types/yardSlot.type'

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
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4 last:border-0">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left">{value ?? '—'}</span>
    </div>
  )
}

function MoneyRow({ label, value }: { label: string; value: number | null | undefined }) {
  if (value == null) return null
  return <DetailRow label={label} value={`${value.toLocaleString('ar-SA')} ر.س`} />
}

export function YardEntryDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const entryId = id ? parseInt(id, 10) : 0

  const [exitModalOpen, setExitModalOpen] = useState(false)

  const { data: entry, isLoading } = useYardEntry(entryId)
  const { mutate: deleteEntry, isPending: isDeleting } = useDeleteYardEntry()
  const slot = entry ? getEntrySlot(entry) : undefined
  const yardId = entry?.yard_id ?? slot?.yard_id
  const { mutate: deleteExit, isPending: isDeletingExit } = useDeleteYardExit(entryId, yardId)

  const exit = entry?.exit ?? null

  const handleDeleteEntry = () => {
    if (!entry) return
    if (confirm(`هل أنت متأكد من حذف سجل الدخول "${entry.entry_number}"؟`)) {
      deleteEntry(
        { id: entry.id, yardId },
        { onSuccess: () => navigate('/yard-entries') },
      )
    }
  }

  const handleDeleteExit = () => {
    if (confirm('هل أنت متأكد من إلغاء تسجيل الخروج؟ سيعود السجل إلى "داخل الساحة".')) {
      deleteExit()
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!entry) {
    return <div className="p-8 text-center text-slate-500">السجل غير موجود</div>
  }

  const isInYard = entry.status === 'active'

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yard-entries" className="hover:text-navy-700 transition-colors">
              سجلات الدخول
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>تفاصيل السجل</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-slate-800 font-mono" dir="ltr">
              {entry.entry_number}
            </h1>
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full ${ENTRY_STATUS_COLORS[entry.status as YardEntryStatus]}`}
            >
              {ENTRY_STATUS_LABELS[entry.status as YardEntryStatus]}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <Link to="/yard-entries">
            <Button variant="outline">العودة للقائمة</Button>
          </Link>
          {isInYard && (
            <Can permission="yard-entries.update">
              <Link to={`/yard-entries/${entry.id}/edit`}>
                <Button variant="outline">
                  <Pencil className="h-4 w-4 ml-2" />
                  تعديل
                </Button>
              </Link>
            </Can>
          )}
          <Can permission="yard-entries.destroy">
            <Button variant="destructive" onClick={handleDeleteEntry} disabled={isDeleting}>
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <DetailCard icon={<ClipboardList className="h-5 w-5" />} title="البيانات الأساسية">
          <div className="space-y-3">
            <DetailRow label="المعرّف:" value={entry.id} />
            <DetailRow
              label="نوع السجل:"
              value={ENTRY_TYPE_LABELS[entry.entry_type as YardEntryType]}
            />
            <DetailRow
              label="الموقع:"
              value={
                slot ? (
                  <span className="font-mono" dir="ltr">
                    {slot.slot_code}
                    <span
                      className={`text-xs mr-2 px-1.5 py-0.5 rounded-full ${YARD_SLOT_STATUS_COLORS[slot.status]}`}
                    >
                      {YARD_SLOT_STATUS_LABELS[slot.status]}
                    </span>
                  </span>
                ) : (
                  entry.yard_slot_id ? `#${entry.yard_slot_id}` : '—'
                )
              }
            />
            <DetailRow
              label="العميل:"
              value={
                entry.client ? (
                  <Link
                    to={`/clients/${entry.client_id}`}
                    className="text-navy-700 hover:underline"
                  >
                    {entry.client.name_ar || entry.client.name}
                  </Link>
                ) : (
                  entry.client_id ? `#${entry.client_id}` : '—'
                )
              }
            />
            <DetailRow
              label="الشحنة:"
              value={
                entry.shipment_id ? (
                  <Link
                    to={`/shipments/${entry.shipment_id}`}
                    className="text-navy-700 hover:underline"
                  >
                    {entry.shipment?.shipment_number ?? `#${entry.shipment_id}`}
                  </Link>
                ) : (
                  <span className="text-slate-400">— غير مرتبط</span>
                )
              }
            />
            {entry.shipment_container && (
              <DetailRow
                label="الحاوية:"
                value={
                  <span dir="ltr">{entry.shipment_container.container_number}</span>
                }
              />
            )}
            <DetailRow
              label="تاريخ الدخول:"
              value={
                <span dir="ltr">
                  {new Date(entry.entered_at).toLocaleString('ar-SA')}
                </span>
              }
            />
            <DetailRow label="أيام مجانية:" value={entry.free_days} />
            {entry.external_reference && (
              <DetailRow
                label="المرجع الخارجي:"
                value={<span dir="ltr">{entry.external_reference}</span>}
              />
            )}
          </div>
        </DetailCard>

        <DetailCard icon={<Package className="h-5 w-5" />} title="بيانات البضاعة">
          <div className="space-y-3">
            <DetailRow
              label="حالة البضاعة عند الاستلام:"
              value={entry.condition_on_entry ?? '—'}
            />
            {entry.item_description && (
              <DetailRow label="الوصف:" value={entry.item_description} />
            )}
            {entry.notes && <DetailRow label="ملاحظات:" value={entry.notes} />}
          </div>
        </DetailCard>
      </div>

      <div className="card overflow-hidden">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {exit ? (
              <LogOut className="h-5 w-5 text-navy-700" />
            ) : (
              <LogIn className="h-5 w-5 text-navy-700" />
            )}
            <h2 className="font-semibold text-slate-800">
              {exit ? 'بيانات الخروج' : 'تسجيل الخروج'}
            </h2>
          </div>
          {isInYard && !exit && (
            <Can permission="yard-exits.store">
              <button
                type="button"
                className="btn-primary text-sm"
                onClick={() => setExitModalOpen(true)}
              >
                <LogOut className="h-4 w-4" />
                تسجيل خروج
              </button>
            </Can>
          )}
          {exit && (
            <div className="flex items-center gap-2">
              <YardExitInvoiceActions
                yardExitId={exit.id}
                contextLabel={entry.entry_number}
                clientLabel={entry.client?.name_ar || entry.client?.name}
              />
              <button
                type="button"
                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                onClick={() => setExitModalOpen(true)}
                title="تعديل"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                onClick={handleDeleteExit}
                disabled={isDeletingExit}
                title="إلغاء الخروج"
              >
                {isDeletingExit ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
            </div>
          )}
        </div>

        {!exit && !isInYard && (
          <div className="p-6 text-center text-slate-500 text-sm">
            السجل ليس «داخل الساحة» — لا يمكن تسجيل خروج.
          </div>
        )}

        {!exit && isInYard && (
          <div className="p-6 text-center text-slate-500">
            <LogOut className="h-10 w-10 mx-auto mb-3 text-slate-300" />
            <p className="font-medium">لم يتم تسجيل الخروج بعد</p>
            <p className="text-sm mt-1">اضغط على «تسجيل خروج» لإتمام العملية</p>
          </div>
        )}

        {exit && (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <DetailRow
                label="تاريخ الخروج:"
                value={
                  <span dir="ltr">{new Date(exit.exited_at).toLocaleString('ar-SA')}</span>
                }
              />
              <DetailRow
                label="حالة البضاعة عند الخروج:"
                value={exit.condition_on_exit ?? '—'}
              />
              {exit.released_to_name && (
                <DetailRow label="المستلِم:" value={exit.released_to_name} />
              )}
              {exit.released_to_phone && (
                <DetailRow
                  label="هاتف المستلِم:"
                  value={<span dir="ltr">{exit.released_to_phone}</span>}
                />
              )}
              {exit.notes && <DetailRow label="ملاحظات:" value={exit.notes} />}
            </div>
            <div className="space-y-3">
              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                  ملخص الرسوم
                </p>
                {exit.storage_days != null && (
                  <DetailRow label="مدة التخزين:" value={`${exit.storage_days} يوم`} />
                )}
                {exit.chargeable_days != null && (
                  <DetailRow label="الأيام المحاسَبة:" value={`${exit.chargeable_days} يوم`} />
                )}
                <MoneyRow label="رسوم التخزين:" value={exit.storage_amount} />
                <MoneyRow label="رسوم الخدمات:" value={exit.services_amount} />
                {exit.total_amount != null && (
                  <div className="border-t border-slate-200 pt-2 mt-2">
                    <div className="flex justify-between text-sm font-bold">
                      <span className="text-slate-700">المبلغ الإجمالي:</span>
                      <span className="text-navy-700 text-base">
                        {exit.total_amount.toLocaleString('ar-SA')} ر.س
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 text-sm text-slate-500 pb-4">
        <Calendar className="h-4 w-4" />
        <span>تم الإنشاء: {new Date(entry.created_at).toLocaleDateString('ar-SA')}</span>
        <span>•</span>
        <span>آخر تحديث: {new Date(entry.updated_at).toLocaleDateString('ar-SA')}</span>
      </div>

      {exitModalOpen && (
        <YardExitModal
          entryId={entry.id}
          yardId={yardId}
          existingExit={exit}
          onClose={() => setExitModalOpen(false)}
        />
      )}
    </div>
  )
}
