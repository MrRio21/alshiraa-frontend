import type { YardExitState } from '../types/yardExit.type'

export const EXIT_STATES: YardExitState[] = ['awaiting_payment', 'ready', 'released']

export const EXIT_STATE_LABELS: Record<YardExitState, string> = {
  awaiting_payment: 'في انتظار السداد',
  ready: 'جاهز للخروج',
  released: 'خرج',
}

export const EXIT_STATE_COLORS: Record<YardExitState, string> = {
  awaiting_payment: 'bg-amber-100 text-amber-800',
  ready: 'bg-emerald-100 text-emerald-700',
  released: 'bg-slate-100 text-slate-600',
}
