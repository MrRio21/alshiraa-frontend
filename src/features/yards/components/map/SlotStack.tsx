import { Clock, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import type { YardMapLevel, YardMapSlot } from '../../types/yardMap.type'
import type { YardSlotStatus } from '../../types/yardSlot.type'
import { EXIT_STATE_LABELS } from '@/features/yard-entries/utils/exitState'
import { SLOT_STATUS_SHORT_LABEL } from '../../utils/slotStatusStyle'

const CELL: Record<YardSlotStatus, string> = {
  occupied: 'border-navy-700 bg-navy-700 text-white hover:bg-navy-600',
  available: 'border-brand-green/40 bg-brand-green/10 text-slate-600 hover:bg-brand-green/20',
  reserved: 'border-brand-amber bg-brand-amber/20 text-slate-700 hover:bg-brand-amber/30',
  maintenance: 'border-brand-steel bg-brand-steel/20 text-slate-700 hover:bg-brand-steel/30',
  inactive: 'border-navy-200 bg-navy-100 text-slate-600 hover:bg-navy-200',
}

/** One slot drawn as it stands: the ground level at the bottom. */
export function SlotStack({
  slot,
  isFound,
  onSelect,
}: {
  slot: YardMapSlot
  /** Given while searching: the levels found stand out from the rest. */
  isFound?: (level: YardMapLevel) => boolean
  onSelect: (level: number) => void
}) {
  return (
    <div>
      <div className="flex flex-col-reverse gap-1">
        {slot.levels.map((level) => (
          <LevelCell key={level.level} level={level} found={isFound?.(level)} onClick={() => onSelect(level.level)} />
        ))}
      </div>
      <p className="mt-1.5 border-t-2 border-navy-200 pt-1 text-center font-mono text-xs font-semibold text-slate-700" dir="ltr">
        {slot.slot_code}
      </p>
    </div>
  )
}

function LevelCell({ level, found, onClick }: { level: YardMapLevel; found?: boolean; onClick: () => void }) {
  const { entry } = level
  const status = t(SLOT_STATUS_SHORT_LABEL[level.status])
  const content = entry ? (entry.container_number ?? entry.entry_number) : status
  const description = [level.label, status, entry && content, entry?.is_overdue && t('متأخرة عن موعد الخروج'), entry?.exit_state && t(EXIT_STATE_LABELS[entry.exit_state])]
    .filter(Boolean)
    .join(' — ')

  return (
    <button
      type="button"
      onClick={onClick}
      title={description}
      aria-label={description}
      className={cn(
        'flex h-8 w-full items-center gap-1.5 rounded-md border px-2 text-[11px] transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700 focus-visible:ring-offset-1',
        CELL[level.status],
        found === true && 'ring-2 ring-brand-amber ring-offset-1',
        found === false && 'opacity-40'
      )}
    >
      <span className="shrink-0 font-mono opacity-70">{level.level}</span>
      <span className={cn('min-w-0 flex-1 truncate text-center', entry && 'font-mono')} dir={entry ? 'ltr' : undefined}>
        {content}
      </span>
      {(entry?.exit_state === 'awaiting_payment' || entry?.exit_state === 'awaiting_invoice') && <Clock className="h-3.5 w-3.5 shrink-0 text-brand-amber" aria-hidden />}
      {entry?.exit_state === 'ready' && <LogOut className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden />}
      {entry?.is_overdue && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-amber" aria-hidden />}
    </button>
  )
}
