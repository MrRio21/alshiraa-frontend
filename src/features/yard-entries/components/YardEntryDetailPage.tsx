import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  Pencil,
  Trash2,
  Package,
  LogOut,
  ClipboardList,
  Link2,
  Truck,
  ClipboardCheck,
  Wallet,
  StickyNote,
  ShieldAlert,
} from 'lucide-react'
import { useYardEntry, useDeleteYardEntry } from '../hooks/useYardEntries'
import { useDeleteYardExit } from '../hooks/useYardExits'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { YardExitModal } from './YardExitModal'
import { YardEntryServicesSection } from './YardEntryServicesSection'
import {
  ENTRY_TYPE_LABELS,
  ENTRY_STATUS_LABELS,
  ENTRY_STATUS_COLORS,
  getEntrySlot,
  getEntryYardName,
  getEntryCargoLabel,
  getConditionStatusLabel,
  getStorageTypeLabel,
  getPricingBasisLabel,
  type YardEntryStatus,
  type YardEntryType,
} from '../types/yardEntry.type'
import {
  getExitReceiverName,
  getExitReceiverPhone,
  getExitServicesAmount,
  getExitStorageAmount,
} from '../types/yardExit.type'
import {
  formatYardDateTime,
  formatYardMoney,
  formatYardStayDuration,
} from '../utils/yardStay'
import { YARD_SLOT_STATUS_LABELS } from '@/features/yards/types/yardSlot.type'
import { t } from '@/i18n/t'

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
    <div className="card p-4 sm:p-6">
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
    <div className="flex flex-wrap justify-between border-b border-slate-100 pb-2 text-sm gap-4 last:border-0">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="min-w-0 break-words font-medium text-slate-800 text-end">{value ?? '—'}</span>
    </div>
  )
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
    if (
      confirm(
        t('هل تريد إلغاء تسجيل الخروج؟ سيعود السجل إلى «داخل الساحة» وتُحسب الرسوم من جديد عند تسجيل الخروج التالي.')
      )
    ) {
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
    return <div className="p-8 text-center text-slate-500">{t('السجل غير موجود')}</div>
  }

  const isInYard = entry.status === 'active'

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yard-entries" className="hover:text-navy-700 transition-colors">
              
              {t('سجلات الدخول والخروج')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تفاصيل الدخول')}</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="break-all text-xl font-bold text-slate-800 font-mono" dir="ltr">
              {entry.entry_number}
            </h1>
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                ENTRY_STATUS_COLORS[entry.status as YardEntryStatus]
              }`}
            >
              {t(ENTRY_STATUS_LABELS[entry.status as YardEntryStatus])}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-2">
            {getEntryYardName(entry)}
            {slot?.slot_code ? ` · ${slot.slot_code}` : ''}
            {' · '}
            {formatYardDateTime(entry.entered_at)}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <Link to="/yard-entries">
            <Button variant="outline">{t('العودة للقائمة')}</Button>
          </Link>
          {isInYard && (
            <Can permission="yard-entries.update">
              <Link to={`/yard-entries/${entry.id}/edit`}>
                <Button variant="outline">
                  <Pencil className="h-4 w-4 ms-2" />
                  
                  {t('تعديل')}
                </Button>
              </Link>
            </Can>
          )}
          {isInYard && !exit && (
            <Can permission="yard-exits.store">
              <Button onClick={() => setExitModalOpen(true)}>
                <LogOut className="h-4 w-4 ms-2" />
                
                {t('تسجيل خروج')}
              </Button>
            </Can>
          )}
          <Can permission="yard-entries.destroy">
            <Button variant="destructive" onClick={handleDeleteEntry} disabled={isDeleting}>
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin ms-2" />
              ) : (
                <Trash2 className="h-4 w-4 ms-2" />
              )}
              
              {t('حذف')}
            </Button>
          </Can>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <DetailCard icon={<ClipboardList className="h-5 w-5" />} title={t('معلومات الدخول')}>
          <div className="space-y-3">
            <DetailRow label={t('نوع الدخول:')} value={t(ENTRY_TYPE_LABELS[entry.entry_type as YardEntryType])} />
            <DetailRow label={t('الساحة:')} value={getEntryYardName(entry)} />
            <DetailRow
              label={t('موقع التخزين:')}
              value={
                slot
                  ? `${slot.slot_code}${
                      slot.status ? ` · ${t(YARD_SLOT_STATUS_LABELS[slot.status]) ?? ''}` : ''
                    }`
                  : '—'
              }
            />
            <DetailRow label={t('الرقم المرجعي:')} value={entry.entry_reference_number ?? '—'} />
            <DetailRow label={t('مرجع الدفعة:')} value={entry.batch_reference ?? '—'} />
            <DetailRow label={t('المرجع الخارجي:')} value={entry.external_reference ?? '—'} />
            <DetailRow label={t('وقت الدخول:')} value={formatYardDateTime(entry.entered_at)} />
            <DetailRow label={t('الخروج المتوقع:')} value={formatYardDateTime(entry.expected_exit_at)} />
            <DetailRow
              label={t('مدة البقاء:')}
              value={formatYardStayDuration(entry.entered_at, exit?.exited_at)}
            />
          </div>
        </DetailCard>

        <DetailCard icon={<Package className="h-5 w-5" />} title={t('الحاوية / الحمولة')}>
          <div className="space-y-3">
            <DetailRow label={t('الحاوية / الحمولة:')} value={getEntryCargoLabel(entry)} />
            <DetailRow label={t('وصف الحمولة:')} value={entry.item_description ?? '—'} />
            <DetailRow label={t('وصف البضاعة:')} value={entry.goods_description ?? '—'} />
            <DetailRow label={t('الوزن:')} value={entry.weight_kg != null ? `${entry.weight_kg} كجم` : '—'} />
            <DetailRow label={t('الحجم:')} value={entry.volume_cbm != null ? `${entry.volume_cbm} م³` : '—'} />
            <DetailRow label={t('عدد الطرود:')} value={entry.packages_count ?? '—'} />
            <DetailRow label={t('رقم الختم:')} value={entry.seal_number ?? '—'} />
          </div>
        </DetailCard>

        <DetailCard icon={<Link2 className="h-5 w-5" />} title={t('الربط بالشحنة أو النقل')}>
          <div className="space-y-3">
            <DetailRow
              label={t('العميل:')}
              value={entry.client?.name_ar || entry.client?.name || '—'}
            />
            <DetailRow
              label={t('الشحنة:')}
              value={
                entry.shipment?.shipment_number ||
                entry.shipment?.transaction_number ||
                (entry.shipment_id ? `مرتبطة` : t('غير مرتبط'))
              }
            />
            <DetailRow
              label={t('حاوية الشحنة:')}
              value={entry.shipment_container?.container_number ?? '—'}
            />
            <DetailRow
              label={t('أمر النقل:')}
              value={entry.transport_order_id ? t('مرتبط') : t('غير مرتبط')}
            />
            <DetailRow label={t('العميل الخارجي:')} value={entry.external_customer_name ?? '—'} />
          </div>
        </DetailCard>

        <DetailCard icon={<Truck className="h-5 w-5" />} title={t('بيانات السيارة والسائق')}>
          <div className="space-y-3">
            <DetailRow label={t('السائق:')} value={entry.driver_name ?? '—'} />
            <DetailRow label={t('الهاتف:')} value={entry.driver_phone ?? '—'} />
            <DetailRow label={t('لوحة المركبة:')} value={entry.vehicle_plate ?? '—'} />
            <DetailRow label={t('إشعار النقل:')} value={entry.transport_notice_number ?? '—'} />
          </div>
        </DetailCard>

        <DetailCard icon={<ClipboardCheck className="h-5 w-5" />} title={t('حالة واستلام الحمولة')}>
          <div className="space-y-3">
            <DetailRow label={t('حالة المعاينة:')} value={getConditionStatusLabel(entry.condition_status)} />
            <DetailRow label={t('الحالة عند الاستلام:')} value={entry.condition_on_entry ?? '—'} />
            <DetailRow label={t('ملاحظات المعاينة:')} value={entry.inspection_notes ?? '—'} />
            <DetailRow label={t('جهاز المسح:')} value={entry.scanned_by_device ?? '—'} />
          </div>
        </DetailCard>

        <DetailCard icon={<Wallet className="h-5 w-5" />} title={t('التخزين والتسعير')}>
          <div className="space-y-3">
            <DetailRow label={t('أيام مجانية:')} value={entry.free_days} />
            <DetailRow label={t('نوع التخزين:')} value={getStorageTypeLabel(entry.storage_type)} />
            <DetailRow label={t('أساس التسعير:')} value={getPricingBasisLabel(entry.pricing_basis)} />
            <DetailRow label={t('السعر:')} value={formatYardMoney(entry.price)} />
            <DetailRow
              label={t('فترة السماح:')}
              value={entry.grace_period_hours != null ? `${entry.grace_period_hours} ساعة` : '—'}
            />
          </div>
        </DetailCard>
      </div>

      <DetailCard icon={<ShieldAlert className="h-5 w-5" />} title={t('معالجة خاصة')}>
        <div className="flex flex-wrap gap-2">
          <span className={`text-xs px-2 py-1 rounded-full ${entry.is_hazardous ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>
            {entry.is_hazardous ? t('مواد خطرة') : t('ليست مواد خطرة')}
          </span>
          <span className={`text-xs px-2 py-1 rounded-full ${entry.is_refrigerated ? 'bg-sky-100 text-sky-700' : 'bg-slate-100 text-slate-500'}`}>
            {entry.is_refrigerated ? t('مبرّد') : t('غير مبرّد')}
          </span>
          <span className={`text-xs px-2 py-1 rounded-full ${entry.needs_special_handling ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
            {entry.needs_special_handling ? t('يحتاج معالجة خاصة') : t('بدون معالجة خاصة')}
          </span>
        </div>
      </DetailCard>

      <DetailCard icon={<StickyNote className="h-5 w-5" />} title={t('الملاحظات')}>
        <div className="space-y-3">
          <DetailRow label={t('ملاحظات:')} value={entry.notes ?? '—'} />
          <DetailRow label={t('تعليمات خاصة:')} value={entry.special_instructions ?? '—'} />
        </div>
      </DetailCard>

      <YardEntryServicesSection entryId={entry.id} yardId={yardId} locked={!!exit} />

      <div className="card overflow-hidden">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LogOut className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">{t('الخروج')}</h2>
          </div>
          {exit?.is_invoiced ? (
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              {t('صدرت فاتورته؛ لا يُعدَّل إلا بعد إلغائها')}
            </span>
          ) : exit && (
            <div className="flex items-center gap-2">
              <Can permission="yard-exits.update">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-sm text-blue-700 hover:bg-blue-50 rounded-md px-2 py-1"
                  onClick={() => setExitModalOpen(true)}
                >
                  <Pencil className="h-4 w-4" />
                  
                  {t('تعديل بيانات الخروج')}
                </button>
              </Can>
              <Can permission="yard-exits.destroy">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-sm text-red-700 hover:bg-red-50 rounded-md px-2 py-1"
                  onClick={handleDeleteExit}
                  disabled={isDeletingExit}
                >
                  {isDeletingExit ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  
                  {t('إلغاء تسجيل الخروج')}
                </button>
              </Can>
            </div>
          )}
        </div>

        {!exit && isInYard && (
          <div className="p-6 text-center text-slate-500">
            <p className="font-medium">{t('لم يتم تسجيل الخروج بعد')}</p>
            <p className="text-sm mt-1">{t('يمكن تسجيل الخروج من هذا السجل مباشرة.')}</p>
          </div>
        )}

        {!exit && !isInYard && (
          <div className="p-6 text-center text-slate-500 text-sm">
            
            {t('لا توجد بيانات خروج معروضة لهذه الحالة.')}
          </div>
        )}

        {exit && (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <DetailRow label={t('وقت الدخول:')} value={formatYardDateTime(entry.entered_at)} />
              <DetailRow label={t('وقت الخروج:')} value={formatYardDateTime(exit.exited_at)} />
              <DetailRow
                label={t('المدة:')}
                value={formatYardStayDuration(entry.entered_at, exit.exited_at)}
              />
              <DetailRow label={t('أيام التخزين:')} value={exit.storage_days ?? '—'} />
              <DetailRow label={t('أيام مجانية مستخدمة:')} value={exit.free_days_used ?? '—'} />
              <DetailRow label={t('أيام محسوبة:')} value={exit.chargeable_days ?? exit.billable_days ?? '—'} />
              <DetailRow label={t('المستلم:')} value={getExitReceiverName(exit)} />
              <DetailRow label={t('هاتف المستلم:')} value={getExitReceiverPhone(exit)} />
              <DetailRow label={t('حالة الخروج:')} value={exit.condition_on_exit ?? '—'} />
              <DetailRow label={t('ملاحظات الخروج:')} value={exit.notes ?? exit.inspection_notes ?? '—'} />
            </div>
            <div className="bg-slate-50 rounded-lg p-4 space-y-2">
              <p className="text-xs font-medium text-slate-500 mb-2">{t('ملخص المبالغ كما أعادها النظام')}</p>
              <DetailRow label={t('رسوم التخزين:')} value={formatYardMoney(getExitStorageAmount(exit))} />
              <DetailRow label={t('رسوم الخدمات:')} value={formatYardMoney(getExitServicesAmount(exit))} />
              {exit.extra_fees != null && Number(exit.extra_fees) > 0 && (
                <DetailRow label={t('رسوم إضافية:')} value={formatYardMoney(exit.extra_fees)} />
              )}
              <div className="border-t border-slate-200 pt-2 mt-2">
                <div className="flex justify-between text-sm font-bold">
                  <span className="text-slate-700">{t('الإجمالي:')}</span>
                  <span className="text-navy-700 text-base">{formatYardMoney(exit.total_amount)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {exitModalOpen && (
        <YardExitModal
          entryId={entry.id}
          yardId={yardId}
          entry={entry}
          existingExit={exit}
          onClose={() => setExitModalOpen(false)}
        />
      )}
    </div>
  )
}
