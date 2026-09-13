import { Link } from 'react-router-dom'
import { UserPlus, ShieldPlus, KeyRound, UserSearch } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

interface QuickAction {
  key: string
  title: string
  description: string
  icon: typeof UserPlus
  href?: string
  permission?: string
  disabled?: boolean
  disabledNote?: string
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    key: 'add-user',
    title: 'إضافة مستخدم',
    description: 'إنشاء حساب موظف جديد',
    icon: UserPlus,
    href: '/users/create',
    permission: 'auth.register',
  },
  {
    key: 'create-role',
    title: 'إنشاء دور',
    description: 'تعريف دور جديد وصلاحياته',
    icon: ShieldPlus,
    href: '/roles/create',
    permission: 'roles.store',
  },
  {
    key: 'permissions',
    title: 'إدارة الصلاحيات',
    description: 'عرض وتنظيم صلاحيات النظام',
    icon: KeyRound,
    href: '/permissions',
    permission: 'permissions.index',
  },
  {
    key: 'without-role',
    title: 'عرض الموظفين بدون أدوار',
    description: 'يتطلب دعمًا إضافيًا من الباك إند',
    icon: UserSearch,
    permission: 'users.index',
    disabled: true,
    disabledNote: 'يتطلب دعمًا إضافيًا من الباك إند',
  },
]

function QuickActionCard({ action }: { action: QuickAction }) {
  const Icon = action.icon
  const isDisabled = action.disabled || !action.href

  const content = (
    <div
      className={cn(
        'card p-4 flex items-start gap-3 h-full transition-colors',
        isDisabled
          ? 'opacity-60 cursor-not-allowed bg-slate-50'
          : 'card-hover cursor-pointer group'
      )}
    >
      <div
        className={cn(
          'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
          isDisabled ? 'bg-slate-200 text-slate-500' : 'bg-navy-gradient shadow-navy text-white'
        )}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="font-medium text-slate-800 text-sm">{t(action.title)}</p>
        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
          {t(action.disabledNote ?? action.description)}
        </p>
      </div>
    </div>
  )

  if (isDisabled || !action.href) {
    return content
  }

  return (
    <Link to={action.href} className="block h-full">
      {content}
    </Link>
  )
}

export function AdminQuickActions() {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold text-slate-800">{t('إجراءات سريعة')}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {QUICK_ACTIONS.map((action) =>
          action.permission ? (
            <Can key={action.key} permission={action.permission}>
              <QuickActionCard action={action} />
            </Can>
          ) : (
            <QuickActionCard key={action.key} action={action} />
          )
        )}
      </div>
    </section>
  )
}
