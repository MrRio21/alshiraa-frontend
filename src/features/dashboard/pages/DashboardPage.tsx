import type { ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { SUPER_ROLES, useAuthStore } from '@/store/authStore';
import { useLogout } from '@/features/auth/hooks/useLogout';
import { transportHomePath } from '@/features/transport/utils/transportSession';
import { isFollowUpDepartmentOnlyUser } from '@/features/shipments/utils/shipmentDepartmentSession';
import { isRepresentativeDepartmentOnlyUser } from '@/features/shipments/utils/representativeQueue';
import { getDepartmentDisplayName } from '@/features/departments/utils/departmentLabels';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';
import { ModuleCard } from '../components/ModuleCard';
import { DASHBOARD_MODULES, filterDashboardModules, withoutHiddenModules } from '../constants/modules';

/** The system is transport-first, so Transport is listed first in the grid. */
const PRIMARY_MODULE_ID = 'transport';

function greetingKey(hour: number): string {
    if (hour >= 4 && hour < 12)
        return 'home.greetingMorning';
    if (hour >= 12 && hour < 24)
        return 'home.greetingEvening';
    return 'home.greetingFallback';
}

function formatToday(now: Date, language: string): string {
    // Gregorian even in ar-SA (whose default calendar is Hijri).
    const locale = language.startsWith('ar') ? 'ar-SA' : 'en-US';
    return new Intl.DateTimeFormat(`${locale}-u-ca-gregory`, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(now);
}

/** Identity section marker: the red slash before a heading. */
function SectionHeading({ children, aside }: {
    children: ReactNode;
    aside?: ReactNode;
}) {
    return (<div className="mb-5 flex flex-wrap items-end justify-between gap-2">
      <h2 className="flex items-center gap-3 text-lg font-semibold text-navy-900">
        <span aria-hidden="true" className="inline-block h-5 w-1.5 -skew-x-[24deg] bg-brand-red"/>
        {children}
      </h2>
      {aside && <p className="text-sm text-brand-steel">{aside}</p>}
    </div>);
}

export default function DashboardPage() {
    const user = useAuthStore((state) => state.user);
    const hasPermission = useAuthStore((state) => state.hasPermission);
    const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission);
    const hasRole = useAuthStore((state) => state.hasRole);
    const { mutate: signOut, isPending: isLoggingOut } = useLogout();
    const { t, i18n } = useTranslation('dashboard');
    const { t: tShell } = useTranslation('shell');

    // Drivers have one job here: their trips. Skip the module grid.
    const isDriverOnly = hasRole(['driver']) && !hasRole([...SUPER_ROLES]) && hasPermission('driver-trips.index');

    const visibleModules = filterDashboardModules(withoutHiddenModules(DASHBOARD_MODULES), {
        hasAnyPermission,
        isSuperRole: hasRole([...SUPER_ROLES]),
        hideFromFollowUpDepartment: isFollowUpDepartmentOnlyUser(user),
        hideFromRepresentativeDepartment: isRepresentativeDepartmentOnlyUser(user),
    }).map((module) => module.id === 'transport'
        ? { ...module, route: transportHomePath(hasPermission) }
        : module)
        .sort((a, b) => Number(b.id === PRIMARY_MODULE_ID) - Number(a.id === PRIMARY_MODULE_ID));

    if (isDriverOnly)
        return <Navigate to="/driver/trips" replace/>;

    const now = new Date();
    const firstName = user?.name?.trim().split(/\s+/)[0];
    const greeting = t(greetingKey(now.getHours()));

    return (<div className="flex min-h-screen flex-col bg-navy-50">
      <section className="relative overflow-hidden bg-navy-700 text-white">
        {/* Supergraphic + one red diagonal (identity graphic language). */}
        <BrandLogo variant="mark" tone="reversed" className="pointer-events-none absolute -bottom-28 -end-24 w-[44rem] opacity-[0.05]"/>
        <span aria-hidden="true" className="absolute bottom-0 end-[18%] top-[76px] hidden w-4 -skew-x-[24deg] bg-brand-red md:block"/>

        <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <BrandLogo tone="reversed" className="w-36 sm:w-44"/>

          <div className="flex items-center gap-2 sm:gap-4">
            <LanguageSwitcher />
            <div className="hidden items-center gap-2 sm:flex">
              <UserAvatar name={user?.name} imageUrl={user?.profile_image_url} size="sm"/>
              <span className="max-w-[12rem] truncate text-sm font-medium">{user?.name}</span>
            </div>
            <button type="button" onClick={() => signOut()} disabled={isLoggingOut} aria-label={tShell('logout')} title={tShell('logout')} className="rounded-lg p-2 text-brand-silver transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50">
              <LogOut className="h-5 w-5"/>
            </button>
          </div>
        </header>

        <div className="relative mx-auto w-full max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pt-12">
          <p className="text-xs text-brand-silver ltr:font-mono ltr:tracking-wide">{formatToday(now, i18n.language)}</p>
          <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">
            {firstName ? t('home.greetingWithName', { greeting, name: firstName }) : greeting}
          </h1>
          <p className="mt-3 max-w-xl text-base text-brand-silver">{t('home.subtitle')}</p>
          {user?.department && (<span className="mt-5 inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/90">
              {getDepartmentDisplayName(user.department)}
            </span>)}
        </div>
      </section>

      <main className="relative mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        {visibleModules.length > 0 && (<section>
            <SectionHeading aside={t('home.modulesCount', { count: visibleModules.length })}>
              {t('home.otherModules')}
            </SectionHeading>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleModules.map((module, i) => (<ModuleCard key={module.id} module={module} index={i + 1}/>))}
            </div>
          </section>)}

        {visibleModules.length === 0 && (<div className="rounded-2xl border border-navy-100 bg-white p-8 text-center text-sm text-brand-steel shadow-card">
            {t('home.noModules')}
          </div>)}
      </main>

      <footer className="mt-auto border-t border-navy-100 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-brand-steel sm:px-6">
          <BrandLogo className="w-24"/>
          <span>{tShell('copyright')}</span>
        </div>
      </footer>
    </div>);
}
