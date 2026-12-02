/** Priority 2 — the user asked for these rows in red and a little larger. */
export function isUrgentPriority(priority?: number | null): boolean {
  return (priority ?? 0) >= 2
}

/**
 * First cell of an urgent row: a red start edge (inset shadow, so the cell
 * keeps the same padding as every other row and stays under its header).
 */
export const URGENT_FIRST_CELL = 'rtl:shadow-[inset_-3px_0_0_#EF5B64] ltr:shadow-[inset_3px_0_0_#EF5B64]'

export const URGENT_ROW = 'bg-red-50/50 hover:bg-red-50'
