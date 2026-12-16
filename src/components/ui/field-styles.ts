import { cn } from '@/lib/utils'

export type FieldSize = 'md' | 'sm'

/** SelectField lists longer than this get a search box. */
export const SEARCH_THRESHOLD = 8

/**
 * One look for every input, select and date field.
 * md matches the `.input` form fields; sm is for list filters.
 * Paddings and icon places are logical (start / end), so they flip with the language.
 */
export function fieldClasses(size: FieldSize = 'md', invalid = false): string {
  return cn(
    'w-full min-w-0 border bg-white text-slate-800 placeholder:text-slate-400 transition-colors',
    'focus:outline-none focus-visible:outline-none',
    'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400',
    size === 'md'
      ? 'min-h-[42px] rounded-xl px-3.5 py-2.5 text-sm leading-5 shadow-[var(--shadow-xs)] focus:ring-2'
      : 'h-9 rounded-lg px-2.5 py-0 text-[13px] focus:ring-1',
    invalid
      ? 'border-red-400 focus:border-red-400 focus:ring-red-200'
      : cn('border-slate-200', size === 'md' ? 'focus:border-navy-700 focus:ring-navy-700/20' : 'focus:border-slate-400 focus:ring-slate-300'),
  )
}

/** Room for an icon at the start / end of a field of this size. */
export const ICON_PAD = {
  md: { start: 'ps-10', end: 'pe-10', iconStart: 'start-3.5', iconEnd: 'end-3.5', icon: 'h-4 w-4' },
  sm: { start: 'ps-8', end: 'pe-8', iconStart: 'start-2.5', iconEnd: 'end-2.5', icon: 'h-3.5 w-3.5' },
} as const
