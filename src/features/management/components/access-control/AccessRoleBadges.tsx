import { getRoleLabel, isManagementRole, isOperationalRole } from '../../utils/accessControlLabels'
import { t } from '@/i18n/t'

function roleClass(name: string): string {
  if (name === 'developer') return 'bg-violet-50 text-violet-800'
  if (name === 'super-admin') return 'bg-cyan-50 text-cyan-800'
  if (name === 'admin') return 'bg-navy-50 text-navy-800'
  if (name === 'manager') return 'bg-amber-50 text-amber-800'
  if (isManagementRole(name)) return 'bg-slate-800/10 text-slate-800'
  if (isOperationalRole(name)) return 'bg-slate-100 text-slate-700'
  return 'bg-slate-100 text-slate-600'
}

export function AccessRoleBadges({ roles }: { roles: Array<{ name: string }> | string[] }) {
  if (!roles.length) return <span className="text-sm text-slate-400">{t('بدون دور')}</span>

  return (
    <div className="flex flex-wrap gap-1">
      {roles.map((role, index) => {
        const name = typeof role === 'string' ? role : role.name
        return (
          <span
            key={`${name}-${index}`}
            className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${roleClass(name)}`}
            title={name}
          >
            {getRoleLabel(name)}
          </span>
        )
      })}
    </div>
  )
}
