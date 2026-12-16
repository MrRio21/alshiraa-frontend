/**
 * One look for every financial report table: compact cells, a header that
 * stays visible while a long report scrolls, navy section / total rows.
 */
export const REPORT_WRAP = 'max-h-[70vh] overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm'
export const REPORT_TABLE = 'w-full text-[13px] tabular-nums [&_td]:align-middle'
export const REPORT_HEAD = 'sticky top-0 z-10 bg-slate-50 text-xs font-semibold text-slate-600 shadow-[0_1px_0_0_theme(colors.slate.200)] [&_th]:whitespace-nowrap'
export const REPORT_ROW = 'border-t border-slate-100 transition-colors hover:bg-slate-50/70'
/** A top-level block (assets, revenue, …). */
export const REPORT_SECTION_ROW = 'bg-navy-50 font-semibold text-navy-900'
/** A group inside a block. */
export const REPORT_GROUP_ROW = 'bg-slate-50 font-semibold text-slate-700'
export const REPORT_SUBTOTAL_ROW = 'border-t border-slate-200 font-semibold text-slate-700'
export const REPORT_TOTAL_ROW = 'border-t border-slate-200 bg-navy-900 font-bold text-white'
export const REPORT_EMPTY_CELL = 'p-6 text-center text-slate-400'
