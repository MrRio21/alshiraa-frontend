import { cn } from '@/lib/utils'
import type { EmployeeStatus } from '../types/hr.types'
import { getEmployeeStatusLabel } from '../utils/hrEnums'

export function EmployeeStatusPill({ status }: { status: EmployeeStatus }) {
  const active = status === 'active'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset',
        active
          ? 'bg-[#2E9B6A]/[0.08] text-[#22774F] ring-[#2E9B6A]/15'
          : 'bg-slate-100 text-slate-600 ring-slate-200'
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-[#2E9B6A]' : 'bg-slate-400')} />
      {getEmployeeStatusLabel(status)}
    </span>
  )
}
