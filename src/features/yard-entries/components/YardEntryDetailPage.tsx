import { type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ClipboardCheck,
  Link2,
  Loader2,
  LogOut,
  Package,
  Pencil,
  StickyNote,
  Trash2,
  Truck,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { useYardEntry, useDeleteYardEntry } from '../hooks/useYardEntries'
import { useDeleteYardExit } from '../hooks/useYardExits'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { ViewDriverIdButton } from './DriverIdImage'
import { ExitStateBadge } from './ExitStateBadge'
import { GateOutCardButton } from './GateOutCard'
import { WaitingExitNotice } from './ReleaseExit'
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
import { getExitPaymentLabel, isPersonEntry } from '../utils/exitPayment'
import { CARGO_TYPE_LABELS, CONTAINER_LOAD_LABELS } from '@/features/yards/types/yardMap.type'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

/** Label and value; `span` gives long text two columns or the whole row. */
type Field = { label: string; value: ReactNode; span?: 'two' | 'row' }

const isFilled = (value: ReactNode) => value != null && value !== '' && value !== '—'

const code = (value: ReactNode) => (isFilled(value) ? <bdi dir="ltr">{value}</bdi> : null)

function InfoCard({
  icon: Icon,
  title,
  action,
  children,
}: {
  icon: LucideIcon
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-base font-bold text-navy-700">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy-100">
            <Icon className="h-[18px] w-[18px]" />
          </span>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Every field as a tile: filled ones are tinted, empty ones stay pale so the data stands out. */
function Tiles({ fields, className }: { fields: Field[]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-2 gap-2.5', className)}>
      {fields.map(({ label, value, span }) => (
        <div
          key={label}
          className={cn(
            'min-w-0 rounded-lg border px-3 py-2.5',
            isFilled(value) ? 'border-transparent bg-navy-50' : 'border-slate-100',
            span === 'two' && 'col-span-2',
            span === 'row' && 'col-span-full'
          )}
        >
          <dt className="text-xs text-slate-500">{label}</dt>
          <dd
            className={cn(
              'mt-1 whitespace-pre-line break-words text-sm',
              isFilled(value) ? 'font-bold text-slate-800' : 'text-slate-400'
            )}
          >
            {isFilled(value) ? value : '—'}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Label and value on one line, for the narrow side cards. */
function Rows({ fields }: { fields: Field[] }) {
  return (
    <dl className="divide-y divide-slate-100">
      {fields.map(({ label, value }) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-2.5 text-sm first:pt-0 last:pb-0">
          <dt className="shrink-0 text-slate-500">{label}</dt>
          <dd className={cn('min-w-0 break-words text-end', isFilled(value) ? 'font-bold text-slate-800' : 'text-slate-400')}>
            {isFilled(value) ? value : '—'}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function YardEntryDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const entryId = id ? parseInt(id, 10) : 0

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
  // Only a registered client is invoiced, so one can still be chosen after the exit.
  const needsClient = exit !== null && !entry.client_id
  const clientName = entry.client?.name_ar || entry.client?.name || entry.external_customer_name
  const linked = (isLinked: unknown) => (isLinked ? t('مرتبط') : t('غير مرتبط'))

  // How much of the planned stay has passed.
  const enteredAt = new Date(entry.entered_at).getTime()
  const expectedAt = entry.expected_exit_at ? new Date(entry.expected_exit_at).getTime() : null
  const now = new Date().getTime()
  const isOverdue = isInYard && !exit && expectedAt != null && expectedAt < now
  const progress = exit || isOverdue
    ? 100
    : expectedAt != null && expectedAt > enteredAt
      ? Math.min(100, Math.max(0, ((now - enteredAt) / (expectedAt - enteredAt)) * 100))
      : 0

  const stats: Field[] = [
    { label: t('الحاوية / الحمولة'), value: <bdi>{getEntryCargoLabel(entry)}</bdi> },
    { label: isPersonEntry(entry) ? t('عميل نقدي غير مسجل') : t('العميل'), value: clientName },
    { label: t('الساحة'), value: getEntryYardName(entry) },
    { label: t('موقع التخزين'), value: slot ? code(entry.place_label ?? slot.slot_code) : null },
  ]

  const cargoFields: Field[] = [
    { label: t('النوع'), value: entry.cargo_type ? t(CARGO_TYPE_LABELS[entry.cargo_type]) : null },
    ...(entry.cargo_type !== 'parcels'
      ? [
          ...(entry.cargo_type !== 'tank' ? [{ label: t('نوع الحاوية'), value: entry.container_type?.name }] : []),
          { label: t('ممتلئة أم فارغة'), value: entry.container_load ? t(CONTAINER_LOAD_LABELS[entry.container_load]) : null },
        ]
      : []),
    { label: t('رقم البيان'), value: code(entry.bayan_number) },
    { label: t('رقم الختم'), value: code(entry.seal_number) },
    { label: t('الوزن'), value: entry.weight_kg != null ? t('{{value}} كجم', { value: entry.weight_kg }) : null },
    { label: t('الحجم'), value: entry.volume_cbm != null ? t('{{value}} م³', { value: entry.volume_cbm }) : null },
    { label: t('عدد الطرود'), value: entry.packages_count },
    { label: t('وصف الحمولة'), value: entry.item_description, span: 'two' },
    { label: t('وصف البضاعة'), value: entry.goods_description, span: 'two' },
  ]

  const handling = [
    { on: entry.is_hazardous, label: entry.is_hazardous ? t('مواد خطرة') : t('ليست مواد خطرة') },
    { on: entry.is_refrigerated, label: entry.is_refrigerated ? t('مبرّد') : t('غير مبرّد') },
    { on: entry.needs_special_handling, label: entry.needs_special_handling ? t('يحتاج معالجة خاصة') : t('بدون معالجة خاصة') },
  ]

  const driverFields: Field[] = [
    { label: t('السائق'), value: entry.driver_name },
    { label: t('الهاتف'), value: code(entry.driver_phone) },
    { label: t('رقم الإقامة'), value: code(entry.driver_id_number) },
    { label: t('لوحة المركبة'), value: entry.vehicle_plate },
    { label: t('إشعار النقل'), value: code(entry.transport_notice_number) },
    { label: t('صورة الهوية'), value: entry.driver_id_image_url ? t('مرفوعة') : null },
  ]

  const conditionFields: Field[] = [
    { label: t('حالة المعاينة'), value: getConditionStatusLabel(entry.condition_status) },
    { label: t('جهاز المسح'), value: entry.scanned_by_device },
    { label: t('الحالة عند الاستلام'), value: entry.condition_on_entry, span: 'two' },
    { label: t('ملاحظات المعاينة'), value: entry.inspection_notes, span: 'row' },
  ]

  const noteFields: Field[] = [
    { label: t('ملاحظات'), value: entry.notes, span: 'row' },
    { label: t('تعليمات خاصة'), value: entry.special_instructions, span: 'row' },
  ]

  const pricingFields: Field[] =
    entry.agreed_days != null
      ? [
          { label: t('مدة الاتفاق'), value: t('{{days}} يوم', { days: entry.agreed_days }) },
          { label: t('سعر المدة كلها'), value: entry.agreed_price != null ? formatYardMoney(Number(entry.agreed_price)) : null },
          { label: t('سعر اليوم الإضافي'), value: entry.extra_day_rate != null ? formatYardMoney(Number(entry.extra_day_rate)) : null },
        ]
      : [
          { label: t('السعر'), value: formatYardMoney(entry.price) },
          { label: t('أساس التسعير'), value: getPricingBasisLabel(entry.pricing_basis) },
          { label: t('نوع التخزين'), value: getStorageTypeLabel(entry.storage_type) },
          { label: t('أيام مجانية'), value: entry.free_days },
          { label: t('فترة السماح'), value: entry.grace_period_hours != null ? t('{{hours}} ساعة', { hours: entry.grace_period_hours }) : null },
        ]

  const referenceFields: Field[] = [
    { label: t('نوع الدخول'), value: t(ENTRY_TYPE_LABELS[entry.entry_type as YardEntryType]) },
    {
      label: t('الشحنة'),
      value: code(entry.shipment?.shipment_number || entry.shipment?.transaction_number) ?? linked(entry.shipment_id),
    },
    { label: t('حاوية الشحنة'), value: code(entry.shipment_container?.container_number) },
    { label: t('أمر النقل'), value: linked(entry.transport_order_id) },
    { label: t('الرقم المرجعي'), value: code(entry.entry_reference_number) },
    { label: t('مرجع دفعة الإدخال'), value: code(entry.batch_reference) },
    { label: t('المرجع الخارجي'), value: code(entry.external_reference) },
    { label: t('العميل الخارجي'), value: entry.external_customer_name },
  ]

  return (
    <div className="space-y-4 animate-slide-up">
      <header className="overflow-hidden rounded-2xl bg-brand-navy text-white shadow-navy">
        <div className="flex flex-wrap items-start justify-between gap-4 p-4 sm:px-6 sm:pt-5">
          <div className="min-w-0">
            <nav className="mb-3 flex items-center gap-1.5 text-xs text-brand-silver" aria-label={t('مسار الصفحة')}>
              <Link to="/yard-entries" className="hover:text-white">
                {t('سجلات الدخول')}
              </Link>
              <ChevronLeft className="h-3.5 w-3.5 ltr:rotate-180" />
              <span className="text-white/90">{t('تفاصيل الدخول')}</span>
            </nav>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="break-all font-mono text-2xl font-bold tracking-tight" dir="ltr">
                {entry.entry_number}
              </h1>
              <span
                className={cn(
                  'rounded-full px-2.5 py-1 text-xs font-medium',
                  ENTRY_STATUS_COLORS[entry.status as YardEntryStatus]
                )}
              >
                {t(ENTRY_STATUS_LABELS[entry.status as YardEntryStatus])}
              </span>
              {isInYard && <ExitStateBadge state={entry.exit_state} className="px-2.5 py-1" />}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isInYard && !exit && (
              <Can permission="yard-exits.store">
                <Button asChild className="bg-brand-red hover:bg-brand-red-dark">
                  <Link to={`/yards/outbound/${entry.id}`}>
                    <LogOut className="h-4 w-4" />
                    {t('تسجيل خروج')}
                  </Link>
                </Button>
              </Can>
            )}
            {(isInYard || needsClient) && (
              <Can permission="yard-entries.update">
                <Button asChild className="bg-white/10 hover:bg-white/20">
                  <Link to={`/yard-entries/${entry.id}/edit`}>
                    <Pencil className="h-4 w-4" />
                    {needsClient ? t('اختيار العميل') : t('تعديل')}
                  </Link>
                </Button>
              </Can>
            )}
            <Can permission="yard-entries.destroy">
              <Button
                className="bg-white/10 hover:bg-white/20"
                size="icon"
                aria-label={t('حذف')}
                title={t('حذف')}
                onClick={handleDeleteEntry}
                disabled={isDeleting}
              >
                {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              </Button>
            </Can>
          </div>
        </div>

        <div className="px-4 pb-5 pt-2 sm:px-6">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs text-brand-silver">{t('وقت الدخول')}</p>
              <p className="mt-1 text-sm font-bold sm:text-base">{formatYardDateTime(entry.entered_at)}</p>
            </div>
            <div className="text-end">
              <p className="text-xs text-brand-silver">{exit ? t('وقت الخروج') : t('الخروج المتوقع')}</p>
              <p className="mt-1 text-sm font-bold sm:text-base">
                {formatYardDateTime(exit ? exit.exited_at : entry.expected_exit_at)}
              </p>
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
            <div
              className={cn('h-full rounded-full', isOverdue ? 'bg-brand-amber' : 'bg-brand-green')}
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <p>
              <span className="text-brand-silver">{t('مدة البقاء')}</span>{' '}
              <span className="font-bold">{formatYardStayDuration(entry.entered_at, exit?.exited_at)}</span>
            </p>
            {isOverdue && (
              <p className="inline-flex items-center gap-1.5 font-medium text-brand-amber">
                <AlertTriangle className="h-4 w-4" />
                {t('تجاوز موعد الخروج')}
              </p>
            )}
            {exit && entry.expected_exit_at && (
              <p>
                <span className="text-brand-silver">{t('الخروج المتوقع')}</span>{' '}
                <span className="font-bold">{formatYardDateTime(entry.expected_exit_at)}</span>
              </p>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 lg:grid-cols-4">
          {stats.map(({ label, value }) => (
            <div key={label} className="min-w-0 bg-brand-navy px-4 py-3.5 sm:px-6">
              <dt className="text-xs text-brand-silver">{label}</dt>
              <dd className="mt-1 break-words text-base font-bold">{isFilled(value) ? value : '—'}</dd>
            </div>
          ))}
        </dl>
      </header>

      {exit && <WaitingExitNotice entryId={entry.id} yardId={yardId} exit={{ ...exit, state: entry.exit_state }} />}

      {exit && (
        <InfoCard
          icon={LogOut}
          title={t('الخروج')}
          action={<div className="flex flex-wrap items-center gap-2">
            <GateOutCardButton exit={exit} />
          {exit.is_invoiced ? (
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              {t('صدرت فاتورته؛ لا يُعدَّل إلا بعد إلغائها')}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Can permission="yard-exits.update">
                <Button asChild variant="outline" size="sm">
                  <Link to={`/yards/outbound/${entry.id}`}>
                    <Pencil className="h-4 w-4" />
                    {t('تعديل بيانات الخروج')}
                  </Link>
                </Button>
              </Can>
              <Can permission="yard-exits.destroy">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={handleDeleteExit}
                  disabled={isDeletingExit}
                >
                  {isDeletingExit ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  {t('إلغاء تسجيل الخروج')}
                </Button>
              </Can>
            </div>
          )}
          </div>}
        >
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <Tiles
              className="content-start sm:grid-cols-3"
              fields={[
                { label: t('أيام التخزين'), value: exit.storage_days },
                { label: t('أيام مجانية مستخدمة'), value: exit.free_days_used },
                { label: t('أيام محسوبة'), value: exit.chargeable_days ?? exit.billable_days },
                { label: t('المستلم'), value: getExitReceiverName(exit) },
                { label: t('هاتف المستلم'), value: code(getExitReceiverPhone(exit)) },
                { label: t('حالة الخروج'), value: exit.condition_on_exit },
                ...(exit.driver_name || exit.vehicle_plate
                  ? [
                      { label: t('سائق الخروج'), value: exit.driver_name },
                      { label: t('جوال السائق'), value: code(exit.driver_phone) },
                      { label: t('رقم الشاحنة'), value: exit.vehicle_plate },
                    ]
                  : []),
                ...(exit.payment_type
                  ? [
                      { label: t('الدفع'), value: getExitPaymentLabel(exit) },
                      { label: t('مرجع الدفع'), value: code(exit.payment_reference), span: 'two' as const },
                    ]
                  : []),
                ...(exit.released_at
                  ? [
                      { label: t('غادرت الساحة'), value: formatYardDateTime(exit.released_at) },
                      { label: t('أكد الخروج'), value: exit.released_by_name },
                    ]
                  : []),
                ...(exit.unpaid_release_reason
                  ? [{ label: t('سبب الخروج بدون سداد'), value: exit.unpaid_release_reason, span: 'row' as const }]
                  : []),
                { label: t('ملاحظات الخروج'), value: exit.notes ?? exit.inspection_notes, span: 'row' },
              ]}
            />
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-navy-100 p-4">
              <Rows
                fields={[
                  { label: t('رسوم التخزين'), value: formatYardMoney(getExitStorageAmount(exit)) },
                  { label: t('رسوم الخدمات'), value: formatYardMoney(getExitServicesAmount(exit)) },
                  ...(Number(exit.extra_fees) > 0
                    ? [{ label: t('رسوم إضافية'), value: formatYardMoney(exit.extra_fees) }]
                    : []),
                ]}
              />
              <p className="flex items-baseline justify-between gap-3 rounded-lg bg-navy-700 px-4 py-3 text-white">
                <span className="text-sm">{t('الإجمالي')}</span>
                <span className="text-xl font-bold">{formatYardMoney(exit.total_amount)}</span>
              </p>
            </div>
          </div>
        </InfoCard>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          <InfoCard icon={Package} title={t('الحمولة')}>
            <Tiles fields={cargoFields} className="sm:grid-cols-4" />
            <ul className="mt-3 flex flex-wrap gap-2" aria-label={t('معالجة خاصة')}>
              {handling.map(({ on, label }) => (
                <li
                  key={label}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium',
                    on ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                  )}
                >
                  {on ? <AlertTriangle className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                  {label}
                </li>
              ))}
            </ul>
          </InfoCard>

          <InfoCard
            icon={Truck}
            title={t('السائق والسيارة')}
            action={
              entry.driver_id_image_url && (
                <ViewDriverIdButton source={entry.driver_id_image_url} variant="outline" size="sm" />
              )
            }
          >
            <Tiles fields={driverFields} className="sm:grid-cols-3" />
          </InfoCard>

          <InfoCard icon={ClipboardCheck} title={t('المعاينة')}>
            <Tiles fields={conditionFields} className="sm:grid-cols-4" />
          </InfoCard>
        </div>

        <div className="min-w-0 space-y-4">
          <InfoCard icon={Wallet} title={t('التسعير')}>
            <Rows fields={pricingFields} />
          </InfoCard>
          <InfoCard icon={Link2} title={t('المراجع')}>
            <Rows fields={referenceFields} />
          </InfoCard>
          <InfoCard icon={StickyNote} title={t('الملاحظات')}>
            <Tiles fields={noteFields} />
          </InfoCard>
        </div>
      </div>

      <YardEntryServicesSection entryId={entry.id} yardId={yardId} locked={!!exit} />
    </div>
  )
}
