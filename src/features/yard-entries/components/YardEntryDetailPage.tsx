import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  Pencil,
  Trash2,
  Calendar,
  Truck,
  Package,
  DollarSign,
  LogOut,
  LogIn,
  ClipboardList,
} from 'lucide-react'
import { useYardEntry } from '../hooks/useYardEntry'
import { useDeleteYardEntry } from '../hooks/useDeleteYardEntry'
import { useDeleteYardExit } from '../hooks/useDeleteYardExit'
import { Button } from '@/components/ui/button'
import { YardExitModal } from './YardExitModal'
import {
  ENTRY_TYPE_LABELS,
  ENTRY_STATUS_LABELS,
  ENTRY_STATUS_COLORS,
  CONDITION_LABELS,
  STORAGE_TYPE_LABELS,
  PRICING_BASIS_LABELS,
  type YardEntryStatus,
  type YardEntryType,
  type YardEntryCondition,
  type YardStorageType,
  type YardPricingBasis,
} from '../types/yardEntry.type'
import { EXIT_CONDITION_LABELS, type ExitCondition } from '../types/yardExit.type'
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
  const { mutate: deleteExit, isPending: isDeletingExit } = useDeleteYardExit(
    entryId,
    entry?.yardSlot?.yard_id,
  )

  const exit = entry?.exit ?? null
  const yardId = entry?.yardSlot?.yard_id

  const handleDeleteEntry = () => {
    if (!entry) return
    if (confirm(`هل أنت متأكد من حذف سجل الدخول "${entry.entry_reference_number}"؟`)) {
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

  const isInYard = entry.status === 0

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
              {entry.entry_reference_number}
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
            <Link to={`/yard-entries/${entry.id}/edit`}>
              <Button variant="outline">
                <Pencil className="h-4 w-4 ml-2" />
                تعديل
              </Button>
            </Link>
          )}
          <Button
            variant="destructive"
            onClick={handleDeleteEntry}
            disabled={isDeleting}
          >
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
        <DetailCard icon={<ClipboardList className="h-5 w-5" />} title="البيانات الأساسية">
          <div className="space-y-3">
            <DetailRow label="المعرّف:" value={entry.id} />
            <DetailRow
              label="نوع البضاعة:"
              value={ENTRY_TYPE_LABELS[entry.entry_type as YardEntryType]}
            />
            <DetailRow
              label="الموقع:"
              value={
                entry.yardSlot ? (
                  <span className="font-mono" dir="ltr">
                    {entry.yardSlot.slot_number}
                    <span
                      className={`text-xs mr-2 px-1.5 py-0.5 rounded-full ${YARD_SLOT_STATUS_COLORS[entry.yardSlot.status]}`}
                    >
                      {YARD_SLOT_STATUS_LABELS[entry.yardSlot.status]}
                    </span>
                  </span>
                ) : (
                  `#${entry.yard_slot_id}`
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
                  `#${entry.client_id}`
                )
              }
            />
            <DetailRow
              label="تاريخ الدخول:"
              value={
                <span dir="ltr">
                  {new Date(entry.entry_date).toLocaleString('ar-SA')}
                </span>
              }
            />
            {entry.container && (
              <DetailRow
                label="الحاوية:"
                value={<span dir="ltr">{entry.container.container_number}</span>}
              />
            )}
            {entry.shipment && (
              <DetailRow
                label="الشحنة:"
                value={
                  <Link
                    to={`/shipments/${entry.shipment_id}`}
                    className="text-navy-700 hover:underline"
                  >
                    #{entry.shipment_id}
                  </Link>
                }
              />
            )}
          </div>
        </DetailCard>

        <DetailCard icon={<Package className="h-5 w-5" />} title="بيانات البضاعة">
          <div className="space-y-3">
            <DetailRow
              label="الحالة عند الاستلام:"
              value={CONDITION_LABELS[entry.condition_status as YardEntryCondition]}
            />
            {entry.goods_description && (
              <DetailRow label="الوصف:" value={entry.goods_description} />
            )}
            {entry.weight_kg != null && (
              <DetailRow label="الوزن:" value={`${entry.weight_kg} كجم`} />
            )}
            {entry.volume_cbm != null && (
              <DetailRow label="الحجم:" value={`${entry.volume_cbm} م³`} />
            )}
            {entry.packages_count != null && (
              <DetailRow label="عدد الطرود:" value={entry.packages_count} />
            )}
            {entry.seal_number && (
              <DetailRow
                label="رقم الختم:"
                value={<span dir="ltr">{entry.seal_number}</span>}
              />
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {entry.is_hazardous && (
                <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                  مواد خطرة
                </span>
              )}
              {entry.is_refrigerated && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                  تبريد مطلوب
                </span>
              )}
              {entry.needs_special_handling && (
                <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                  معالجة خاصة
                </span>
              )}
            </div>
          </div>
        </DetailCard>

        {(entry.driver_name || entry.vehicle_plate || entry.driver_phone) && (
          <DetailCard icon={<Truck className="h-5 w-5" />} title="بيانات السائق والمركبة">
            <div className="space-y-3">
              {entry.driver_name && (
                <DetailRow label="السائق:" value={entry.driver_name} />
              )}
              {entry.driver_phone && (
                <DetailRow
                  label="الهاتف:"
                  value={<span dir="ltr">{entry.driver_phone}</span>}
                />
              )}
              {entry.vehicle_plate && (
                <DetailRow
                  label="لوحة المركبة:"
                  value={<span dir="ltr">{entry.vehicle_plate}</span>}
                />
              )}
              {entry.transport_notice_number && (
                <DetailRow
                  label="إشعار النقل:"
                  value={<span dir="ltr">{entry.transport_notice_number}</span>}
                />
              )}
            </div>
          </DetailCard>
        )}

        <DetailCard icon={<DollarSign className="h-5 w-5" />} title="بيانات التسعير">
          <div className="space-y-3">
            <DetailRow
              label="نوع التخزين:"
              value={STORAGE_TYPE_LABELS[entry.storage_type as YardStorageType]}
            />
            <DetailRow
              label="أساس التسعير:"
              value={PRICING_BASIS_LABELS[entry.pricing_basis as YardPricingBasis]}
            />
            {entry.price != null && (
              <DetailRow
                label="السعر:"
                value={`${entry.price.toLocaleString('ar-SA')} ر.س`}
              />
            )}
            {entry.grace_period_hours != null && (
              <DetailRow
                label="فترة السماح:"
                value={`${entry.grace_period_hours} ساعة`}
              />
            )}
          </div>
        </DetailCard>
      </div>

      {/* Exit Section */}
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
            <button
              type="button"
              className="btn-primary text-sm"
              onClick={() => setExitModalOpen(true)}
            >
              <LogOut className="h-4 w-4" />
              تسجيل خروج
            </button>
          )}
          {exit && (
            <div className="flex items-center gap-2">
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
            السجل ليس "داخل الساحة" — لا يمكن تسجيل خروج.
          </div>
        )}

        {!exit && isInYard && (
          <div className="p-6 text-center text-slate-500">
            <LogOut className="h-10 w-10 mx-auto mb-3 text-slate-300" />
            <p className="font-medium">لم يتم تسجيل الخروج بعد</p>
            <p className="text-sm mt-1">اضغط على "تسجيل خروج" لإتمام العملية</p>
          </div>
        )}

        {exit && (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <DetailRow
                label="تاريخ الخروج:"
                value={
                  <span dir="ltr">{new Date(exit.exit_date).toLocaleString('ar-SA')}</span>
                }
              />
              <DetailRow
                label="حالة البضاعة عند الخروج:"
                value={EXIT_CONDITION_LABELS[exit.condition_on_exit as ExitCondition]}
              />
              {exit.receiver_name && (
                <DetailRow label="المستلِم:" value={exit.receiver_name} />
              )}
              {exit.receiver_phone && (
                <DetailRow
                  label="هاتف المستلِم:"
                  value={<span dir="ltr">{exit.receiver_phone}</span>}
                />
              )}
            </div>
            <div className="space-y-3">
              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                  ملخص الرسوم
                </p>
                <DetailRow
                  label="مدة التخزين:"
                  value={`${exit.total_duration_days} يوم`}
                />
                {exit.grace_period_days != null && (
                  <DetailRow
                    label="أيام السماح:"
                    value={`${exit.grace_period_days} يوم`}
                  />
                )}
                <DetailRow
                  label="الأيام المحاسَبة:"
                  value={`${exit.billable_days} يوم`}
                />
                <MoneyRow label="رسوم التخزين:" value={exit.storage_fees} />
                <MoneyRow label="رسوم المناولة:" value={exit.handling_fees} />
                <MoneyRow label="رسوم إضافية:" value={exit.extra_fees} />
                <div className="border-t border-slate-200 pt-2 mt-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span className="text-slate-700">المبلغ الإجمالي:</span>
                    <span className="text-navy-700 text-base">
                      {exit.total_amount.toLocaleString('ar-SA')} ر.س
                    </span>
                  </div>
                </div>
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
