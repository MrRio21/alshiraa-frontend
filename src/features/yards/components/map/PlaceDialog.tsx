import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, Loader2, LogIn, LogOut, Pencil, Trash2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { SearchableOptionSelect } from '@/components/shared/SearchableOptionSelect'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ExitStateBadge } from '@/features/yard-entries/components/ExitStateBadge'
import { formatYardDate, formatYardDateTime } from '@/features/yard-entries/utils/yardStay'
import { t, useI18nLanguage } from '@/i18n/t'
import { useMoveYardEntry } from '../../hooks/useYardMap'
import { useDeleteYardSlot, useUpdateYardSlot } from '../../hooks/useYardSlots'
import { CARGO_TYPE_LABELS, type YardMap, type YardMapEntry, type YardMapSlot } from '../../types/yardMap.type'
import type { YardSlotStatus } from '../../types/yardSlot.type'
import { SLOT_STATUS_SHORT_LABEL } from '../../utils/slotStatusStyle'
import { freePlaces, levelsAbove, placesToMove, type MapPlace } from '../../utils/yardMap'
import { RefusalNote } from './RefusalNote'

/** What sits in one place of the map, and what can be done with it. */
export function PlaceDialog({
  yardId,
  map,
  place,
  onEditSlot,
  onClose,
}: {
  yardId: number
  map: YardMap
  place: MapPlace
  onEditSlot: () => void
  onClose: () => void
}) {
  const { slot, level } = place
  const freeHere = freePlaces(map).some((free) => free.slotId === slot.id)

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="sm:overflow-visible">
        <DialogHeader className="px-6 sm:ps-0">
          <DialogTitle>
            {t('المكان')} <bdi dir="ltr" className="font-mono">{level.label}</bdi>
          </DialogTitle>
          <DialogDescription>
            {t(SLOT_STATUS_SHORT_LABEL[level.status])}
            {' · '}
            {level.level === 1 ? t('الدور الأرضي') : t('الدور {{level}}', { level: level.level })}
          </DialogDescription>
        </DialogHeader>
        {level.entry ? (
          <Occupant yardId={yardId} map={map} place={place} entry={level.entry} onClose={onClose} />
        ) : level.status === 'occupied' ? (
          <p className="text-sm text-slate-600">{t('هذا المكان مشغول.')}</p>
        ) : (
          <>
            {!freeHere && level.status === 'available' && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-slate-700">
                {t('لا يُستخدم هذا الموقع الآن: املأ أولًا الأدوار الأقل الفارغة في باقي مواقع المنطقة.')}
              </p>
            )}
            {freeHere && (
              <Can permission="yard-entries.store">
                <Button asChild>
                  <Link to={`/yard-entries/new?yard_id=${yardId}&yard_slot_id=${slot.id}`}>
                    <LogIn />
                    {t('تسجيل دخول في هذا الموقع')}
                  </Link>
                </Button>
              </Can>
            )}
          <EmptyPlace yardId={yardId} place={place} hasCargo={slot.levels.some((l) => l.status === 'occupied')} onClose={onClose} />
          </>
        )}
        <SlotActions
          yardId={yardId}
          slot={slot}
          single={map.unzoned.slots.some((s) => s.id === slot.id)}
          onEdit={onEditSlot}
          onClose={onClose}
        />
      </DialogContent>
    </Dialog>
  )
}

function SlotActions({
  yardId,
  slot,
  single,
  onEdit,
  onClose,
}: {
  yardId: number
  slot: YardMapSlot
  /** Outside any zone, so it can be deleted alone. */
  single: boolean
  onEdit: () => void
  onClose: () => void
}) {
  const remove = useDeleteYardSlot(yardId)
  const empty = slot.levels.every((level) => level.status !== 'occupied')

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm text-slate-500">
      <span>{t('الموقع')} <bdi dir="ltr" className="font-mono">{slot.slot_code}</bdi></span>
      <span className="flex gap-1">
        <Can permission="yard-slots.update">
          <button type="button" className="btn-ghost btn-sm" onClick={onEdit}>
            <Pencil className="h-3.5 w-3.5" />
            {t('تعديل بيانات الموقع')}
          </button>
        </Can>
        {single && empty && (
          <Can permission="yard-slots.destroy">
            <button
              type="button"
              className="btn-ghost btn-sm text-brand-red"
              disabled={remove.isPending}
              onClick={() => {
                if (confirm(t('حذف الموقع {{code}}؟', { code: slot.slot_code }))) remove.mutate(slot.id, { onSuccess: onClose })
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('حذف')}
            </button>
          </Can>
        )}
      </span>
    </div>
  )
}

function Occupant({
  yardId,
  map,
  place,
  entry,
  onClose,
}: {
  yardId: number
  map: YardMap
  place: MapPlace
  entry: YardMapEntry
  onClose: () => void
}) {
  const lang = useI18nLanguage()
  const [moving, setMoving] = useState(false)
  const above = levelsAbove(place.slot, place.level.level)
  const client = lang === 'en' ? (entry.client_name_en ?? entry.client_name_ar) : entry.client_name_ar
  const tags = [entry.is_hazardous && t('خطرة'), entry.is_refrigerated && t('مبردة')].filter(Boolean)

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <Info label={t('رقم الدخول')}><bdi dir="ltr" className="font-mono">{entry.entry_number}</bdi></Info>
        <Info label={t('النوع')}>
          {entry.cargo_type ? t(CARGO_TYPE_LABELS[entry.cargo_type]) : '—'}
          {tags.length > 0 && ` (${tags.join('، ')})`}
        </Info>
        <Info label={t('رقم الحاوية')}><bdi dir="ltr" className="font-mono">{entry.container_number ?? '—'}</bdi></Info>
        <Info label={t('العميل')}>{client ?? '—'}</Info>
        <Info label={t('وقت الدخول')}>{formatYardDateTime(entry.entered_at)}</Info>
        <Info label={t('الخروج المتوقع')}>
          {entry.expected_exit_at ? formatYardDate(entry.expected_exit_at) : '—'}
          {entry.is_overdue && (
            <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">{t('متأخرة')}</span>
          )}
        </Info>
        {entry.exit_state && (
          <Info label={t('حالة الخروج')}><ExitStateBadge state={entry.exit_state} /></Info>
        )}
      </dl>

      {above.length > 0 && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-slate-700">
          {t('لنقلها أو إخراجها، حرّك ما فوقها أولًا:')}{' '}
          <bdi dir="ltr" className="font-mono">{above.map((l) => l.label).join(', ')}</bdi>
        </p>
      )}

      {moving ? (
        <MoveForm yardId={yardId} map={map} place={place} entryId={entry.id} onCancel={() => setMoving(false)} onDone={onClose} />
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          <Can permission="yard-entries.show">
            <Button asChild variant="outline">
              <Link to={`/yard-entries/${entry.id}`}>{t('فتح سجل الدخول')}</Link>
            </Button>
          </Can>
          <Can permission="yard-entries.update">
            <Button type="button" disabled={above.length > 0} onClick={() => setMoving(true)}>
              <ArrowLeftRight />
              {t('نقل إلى مكان آخر')}
            </Button>
          </Can>
          {/* A recorded exit goes on from the entry's page. */}
          {!entry.exit_state && (
            <Can permission="yard-exits.store">
              {above.length > 0 ? (
                <Button type="button" className="bg-brand-red" disabled>
                  <LogOut />
                  {t('تسجيل خروج')}
                </Button>
              ) : (
                <Button asChild className="bg-brand-red hover:bg-brand-red-dark">
                  <Link to={`/yards/outbound/${entry.id}`}>
                    <LogOut />
                    {t('تسجيل خروج')}
                  </Link>
                </Button>
              )}
            </Can>
          )}
        </div>
      )}
    </div>
  )
}

function MoveForm({
  yardId,
  map,
  place,
  entryId,
  onCancel,
  onDone,
}: {
  yardId: number
  map: YardMap
  place: MapPlace
  entryId: number
  onCancel: () => void
  onDone: () => void
}) {
  const [target, setTarget] = useState<number | null>(null)
  const [reason, setReason] = useState('')
  const move = useMoveYardEntry(yardId)

  const options = placesToMove(map, place.slot.id).map((free) => ({ id: free.slotId, name: free.label, level: free.level }))
  const chosen = options.find((option) => option.id === target)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!chosen || move.isPending) return
    move.mutate(
      // The level shown is sent, so the entry never lands somewhere else silently.
      { entryId, data: { yard_slot_id: chosen.id, slot_level: chosen.level, reason: reason.trim() || undefined } },
      { onSuccess: onDone }
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4 border-t border-slate-100 pt-4">
      <div className="space-y-2">
        <Label htmlFor="move-target">{t('المكان الجديد')}</Label>
        <SearchableOptionSelect
          id="move-target"
          options={options}
          value={chosen ? chosen.id : null}
          onChange={setTarget}
          allowEmpty={false}
          placeholder={options.length > 0 ? t('اختر مكانًا متاحًا') : t('لا توجد أماكن متاحة')}
          searchPlaceholder={t('ابحث بكود المكان...')}
          disabled={options.length === 0}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="move-reason">{t('سبب النقل (اختياري)')}</Label>
        <Input id="move-reason" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
      </div>
      <RefusalNote error={move.error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>{t('إلغاء')}</Button>
        <Button type="submit" disabled={!chosen || move.isPending}>
          {move.isPending && <Loader2 className="animate-spin" />}
          {t('تأكيد النقل')}
        </Button>
      </div>
    </form>
  )
}

const EMPTY_STATUSES: YardSlotStatus[] = ['available', 'reserved', 'maintenance', 'inactive']

function EmptyPlace({ yardId, place, hasCargo, onClose }: { yardId: number; place: MapPlace; hasCargo: boolean; onClose: () => void }) {
  const update = useUpdateYardSlot(yardId)
  const { slot } = place

  if (hasCargo) {
    return <p className="text-sm text-slate-600">{t('المكان فارغ. لا تتغير حالة الموقع ما دامت فيه حاويات.')}</p>
  }

  return (
    <Can permission="yard-slots.update" fallback={<p className="text-sm text-slate-600">{t('المكان فارغ.')}</p>}>
      <div className="space-y-2">
        <p className="text-sm text-slate-600">
          {t('حالة الموقع')} <bdi dir="ltr" className="font-mono">{slot.slot_code}</bdi> {t('بكل أدواره:')}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {EMPTY_STATUSES.map((status) => (
            <Button
              key={status}
              type="button"
              variant={slot.status === status ? 'default' : 'outline'}
              aria-pressed={slot.status === status}
              disabled={update.isPending || slot.status === status}
              onClick={() => update.mutate({ id: slot.id, data: { status } }, { onSuccess: onClose })}
            >
              {t(SLOT_STATUS_SHORT_LABEL[status])}
            </Button>
          ))}
        </div>
      </div>
    </Can>
  )
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-800">{children}</dd>
    </div>
  )
}
