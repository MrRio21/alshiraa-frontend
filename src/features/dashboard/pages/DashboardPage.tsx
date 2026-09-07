import { Ship, LogOut, User } from 'lucide-react'
import { SUPER_ROLES, useAuthStore } from '@/store/authStore'
import { useLogout } from '@/features/auth/hooks/useLogout'
import { Button } from '@/components/ui/button'
import { transportHomePath } from '@/features/transport/utils/transportSession'
import { ModuleCard } from '../components/ModuleCard'
import { DASHBOARD_MODULES, filterDashboardModules } from '../constants/modules'

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)
  const hasRole = useAuthStore((state) => state.hasRole)
  const { mutate: signOut, isPending: isLoggingOut } = useLogout()

  const visibleModules = filterDashboardModules(DASHBOARD_MODULES, {
    hasAnyPermission,
    isSuperRole: hasRole([...SUPER_ROLES]),
  }).map((module) =>
    module.id === 'transport'
      ? { ...module, route: transportHomePath(hasPermission) }
      : module
  )

  return (
    <div className="flex min-h-screen flex-col bg-[#f0f4f8]" dir="rtl">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-700">
            <Ship className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-navy-900">GSL ERP</h1>
            <p className="text-xs text-slate-500">Global Sail Logistics</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-100">
              <User className="h-4 w-4 text-navy-700" />
            </div>
            <span className="text-sm font-medium text-slate-700">{user?.name}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => signOut()}
            disabled={isLoggingOut}
            className="text-slate-500"
            aria-label="تسجيل الخروج"
          >
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <div className="mb-8 rounded-2xl bg-gradient-to-l from-navy-800 to-navy-600 p-8 text-white shadow-lg">
          <h2 className="mb-2 text-2xl font-bold">مرحباً بك في نظام GSL ERP</h2>
          <p className="text-white/80">اختر الوحدة التي تريد العمل عليها من القائمة أدناه</p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleModules.map((module) => (
            <ModuleCard key={module.id} module={module} />
          ))}
        </div>
      </main>

      <footer className="mt-auto border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-500">
        © 2026 Global Sail Logistics. جميع الحقوق محفوظة.
      </footer>
    </div>
  )
}
