import type { YardExitState } from '../types/yardExit.type'

export const EXIT_STATES: YardExitState[] = ['awaiting_invoice', 'awaiting_payment', 'ready', 'released']

export const EXIT_STATE_LABELS: Record<YardExitState, string> = {
  awaiting_invoice: 'في انتظار الفاتورة',
  awaiting_payment: 'في انتظار السداد',
  ready: 'جاهز للخروج',
  released: 'خرج',
}

export const EXIT_STATE_COLORS: Record<YardExitState, string> = {
  awaiting_invoice: 'bg-sky-100 text-sky-800',
  awaiting_payment: 'bg-amber-100 text-amber-800',
  ready: 'bg-emerald-100 text-emerald-700',
  released: 'bg-slate-100 text-slate-600',
}

/** The exit page on the invoice of a recorded exit. */
export const exitInvoicePath = (entryId: number) => `/yards/outbound/${entryId}?step=invoice`
