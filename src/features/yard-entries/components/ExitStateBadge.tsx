import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import type { YardExitState } from '../types/yardExit.type'
import { EXIT_STATE_COLORS, EXIT_STATE_LABELS } from '../utils/exitState'

/** Where a recorded exit stands; nothing when no exit is recorded. */
export function ExitStateBadge({ state, className }: { state?: YardExitState | null; className?: string }) {
  if (!state) return null
  return (
    <span className={cn('inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium', EXIT_STATE_COLORS[state], className)}>
      {t(EXIT_STATE_LABELS[state])}
    </span>
  )
}
