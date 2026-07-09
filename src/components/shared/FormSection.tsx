import type { LucideIcon } from 'lucide-react'

interface FormSectionProps {
  title: string
  icon?: LucideIcon
  description?: string
}

export function FormSection({ title, icon: Icon, description }: FormSectionProps) {
  return (
    <div className="flex items-center gap-3 mb-1">
      {Icon && (
        <div className="w-7 h-7 rounded-lg bg-navy-50 flex items-center justify-center flex-shrink-0">
          <Icon className="w-3.5 h-3.5 text-navy-700" />
        </div>
      )}
      <div>
        <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
        {description && <p className="text-xs text-slate-400">{description}</p>}
      </div>
    </div>
  )
}
