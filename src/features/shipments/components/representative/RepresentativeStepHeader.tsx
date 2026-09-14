import { Check } from 'lucide-react'
import type { RepresentativeStepState } from '../../utils/representativeQueue'
import { t } from '@/i18n/t'

interface RepresentativeStepHeaderProps {
  step: number
  title: string
  state: RepresentativeStepState
  description?: string
}

const STATE_BADGE: Record<RepresentativeStepState, string> = {
  done: 'bg-emerald-50 text-emerald-800',
  current: 'bg-navy-50 text-navy-800',
  locked: 'bg-slate-100 text-slate-600',
}

const STATE_LABEL: Record<RepresentativeStepState, string> = {
  done: 'مكتملة',
  current: 'الخطوة الحالية',
  locked: 'بانتظار الخطوة السابقة',
}

export function RepresentativeStepHeader({
  step,
  title,
  state,
  description,
}: RepresentativeStepHeaderProps) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
            state === 'done'
              ? 'bg-emerald-600 text-white'
              : state === 'current'
                ? 'bg-navy-700 text-white'
                : 'bg-slate-200 text-slate-500'
          }`}
        >
          {state === 'done' ? <Check className="h-3 w-3" /> : step}
        </span>
        <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
        <span className={`inline-flex rounded-full px-2 py-0 text-[10px] font-medium ${STATE_BADGE[state]}`}>
          {t(STATE_LABEL[state])}
        </span>
      </div>
      {description && <p className="text-xs text-slate-500">{description}</p>}
    </div>
  )
}

interface RepresentativeWorkflowProgressProps {
  steps: { step: number; label: string; state: RepresentativeStepState }[]
}

export function RepresentativeWorkflowProgress({ steps }: RepresentativeWorkflowProgressProps) {
  return (
    <ol className="card grid grid-cols-3 gap-1 p-2">
      {steps.map((item) => (
        <li key={item.step} className="flex min-w-0 items-center gap-1.5">
          <span
            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
              item.state === 'done'
                ? 'bg-emerald-600 text-white'
                : item.state === 'current'
                  ? 'bg-navy-700 text-white'
                  : 'bg-slate-200 text-slate-500'
            }`}
          >
            {item.state === 'done' ? <Check className="h-3 w-3" /> : item.step}
          </span>
          <p className="min-w-0 truncate text-xs font-medium text-slate-800">{t(item.label)}</p>
        </li>
      ))}
    </ol>
  )
}
