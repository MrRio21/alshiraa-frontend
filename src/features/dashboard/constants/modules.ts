import type { LucideIcon } from 'lucide-react';
import { Users, Truck, Warehouse, Settings, CheckSquare, Building2, Gauge, UserCog, SlidersHorizontal, Calculator, } from 'lucide-react';
import { MANAGEMENT_ANY_PERMISSION, SETTINGS_SHOW } from '@/features/management/constants/permissions';
import { ACCOUNTS_INDEX, CLIENT_DEPOSITS_INDEX, PURCHASE_INVOICES_INDEX, PAYMENT_VOUCHERS_INDEX, SERVICE_EXPENSES_INDEX, SHIPMENT_SERVICES_INDEX } from '@/features/accounting/constants/permissions';
export interface DashboardModule {
    id: string;
    title: string;
    icon: LucideIcon;
    color: string;
    route: string;
    description: string;
    /** Hide this module card unless the user holds at least one of these permissions. */
    requiredAnyPermission?: string[];
    /** Hide from developer / super-admin (permission bypass still applies to routes). */
    hideFromSuperRoles?: boolean;
    /** Temporarily hidden from the dashboard UI (route and permissions stay intact). */
    hidden?: boolean;
}
/** Drops modules temporarily hidden from the UI. */
export function withoutHiddenModules(modules: DashboardModule[]): DashboardModule[] {
    return modules.filter((module) => !module.hidden);
}
export function filterDashboardModules(modules: DashboardModule[], options: {
    hasAnyPermission: (permissions: string[]) => boolean;
    isSuperRole?: boolean;
}): DashboardModule[] {
    return modules.filter((module) => {
        if (module.hideFromSuperRoles && options.isSuperRole)
            return false;
        if (!module.requiredAnyPermission)
            return true;
        return options.hasAnyPermission(module.requiredAnyPermission);
    });
}
export const DASHBOARD_MODULES: DashboardModule[] = [
    {
        id: 'management',
        title: 'management.title',
        description: 'management.description',
        icon: Gauge,
        color: '#0e4d6b',
        route: '/management',
        hidden: true,
        requiredAnyPermission: [...MANAGEMENT_ANY_PERMISSION],
    },
    {
        id: 'transport',
        title: 'transport.title',
        description: 'transport.description',
        icon: Truck,
        color: '#f59e0b',
        route: '/transport/work-queue',
        requiredAnyPermission: [
            'transport-work-queue.index',
            'transport-orders.index',
            'transport-trips.index',
            'transport-carriers.index',
            'transport-drivers.index',
            'transport-vehicles.index',
        ],
    },
    {
        id: 'yards',
        title: 'yards.title',
        description: 'yards.description',
        icon: Warehouse,
        color: '#8b5cf6',
        route: '/yards/dashboard',
        requiredAnyPermission: [
            'yards.index',
            'yard-entries.index',
            'yard-service-rates.index',
        ],
    },
    {
        id: 'hr',
        title: 'hr.title',
        description: 'hr.description',
        icon: UserCog,
        color: '#0e7490',
        route: '/hr/employees',
        requiredAnyPermission: ['employees.index', 'hr-drivers.index', 'job-titles.index'],
    },
    {
        id: 'clients',
        title: 'clients.title',
        description: 'clients.description',
        icon: Users,
        color: '#3b82f6',
        route: '/clients',
    },
    {
        id: 'admin',
        title: 'admin.title',
        description: 'admin.description',
        icon: Settings,
        color: '#64748b',
        route: '/admin',
        requiredAnyPermission: ['users.index', 'roles.index', 'permissions.index', 'departments.index'],
    },
    {
        id: 'settings',
        title: 'settings.title',
        description: 'settings.description',
        icon: Building2,
        color: '#475569',
        route: '/settings/company',
        requiredAnyPermission: ['company-settings.show'],
        hideFromSuperRoles: true,
    },
    {
        id: 'accounting',
        title: 'accounting.title',
        description: 'accounting.description',
        icon: Calculator,
        color: '#0f766e',
        route: '/accounting/shipments',
        requiredAnyPermission: [SHIPMENT_SERVICES_INDEX, SERVICE_EXPENSES_INDEX, CLIENT_DEPOSITS_INDEX, PURCHASE_INVOICES_INDEX, PAYMENT_VOUCHERS_INDEX, ACCOUNTS_INDEX],
    },
    {
        id: 'app-settings',
        title: 'appSettings.title',
        description: 'appSettings.description',
        icon: SlidersHorizontal,
        color: '#334155',
        route: '/settings/accounting',
        requiredAnyPermission: [SETTINGS_SHOW],
    },
    {
        id: 'tasks',
        title: 'tasks.title',
        description: 'tasks.description',
        icon: CheckSquare,
        color: '#f97316',
        route: '/tasks',
        hidden: true,
        requiredAnyPermission: ['todos.my', 'todos.index', 'todos.store'],
    },
];
