import type { LucideIcon } from 'lucide-react'

interface FormSectionProps {
  title: string
  icon?: LucideIcon
  description?: string
}

export function FormSection({ title, icon: Icon, description }: FormSectionProps) {
  return (
    <div className="mb-1 flex min-w-0 items-start gap-3">
      {Icon && (
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-50">
          <Icon className="h-3.5 w-3.5 text-navy-700" />
        </div>
      )}
      <div className="min-w-0">
        <h3 className="break-words text-sm font-semibold text-slate-700">{title}</h3>
        {description && <p className="break-words text-xs text-slate-400">{description}</p>}
      </div>
    </div>
  )
}
