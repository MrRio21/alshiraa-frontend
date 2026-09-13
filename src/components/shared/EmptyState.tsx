import type { LucideIcon } from 'lucide-react'
import { Inbox, Plus } from 'lucide-react'
import { t } from '@/i18n/t'

interface EmptyStateProps {
  title: string
  description?: string
  action?: { label: string; onClick: () => void }
  icon?: LucideIcon
  colSpan?: number
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Inbox,
  colSpan = 99,
}: EmptyStateProps) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
            <Icon className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="font-semibold text-slate-600 mb-1">{t(title)}</h3>
          {description && <p className="text-sm text-slate-400 mb-4">{t(description)}</p>}
          {action && (
            <button type="button" onClick={action.onClick} className="btn-primary btn-sm">
              <Plus className="w-4 h-4" />
              {t(action.label)}
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}
