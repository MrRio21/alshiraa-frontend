import type { LucideIcon } from 'lucide-react';
import { Shield, Users, Truck, Warehouse, Wallet, Settings, CheckSquare, Building2, Gauge, Container, } from 'lucide-react';
import { MANAGEMENT_ANY_PERMISSION } from '@/features/management/constants/permissions';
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
    /** Hide from follow-up department employees (privileged roles still see it). */
    hideFromFollowUpDepartment?: boolean;
    /** Hide from representative-department employees (privileged roles still see it). */
    hideFromRepresentativeDepartment?: boolean;
}
export function filterDashboardModules(modules: DashboardModule[], options: {
    hasAnyPermission: (permissions: string[]) => boolean;
    isSuperRole?: boolean;
    hideFromFollowUpDepartment?: boolean;
    hideFromRepresentativeDepartment?: boolean;
}): DashboardModule[] {
    return modules.filter((module) => {
        if (module.hideFromFollowUpDepartment && options.hideFromFollowUpDepartment)
            return false;
        if (module.hideFromRepresentativeDepartment && options.hideFromRepresentativeDepartment)
            return false;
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
        requiredAnyPermission: [...MANAGEMENT_ANY_PERMISSION],
    },
    {
        id: 'customs',
        title: 'customs.title',
        description: 'customs.description',
        icon: Shield,
        color: '#1B4F9C',
        route: '/shipments',
        requiredAnyPermission: ['shipments.index', 'daily-updates.index'],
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
        id: 'container-extensions',
        title: 'containerExtensions.title',
        description: 'containerExtensions.description',
        icon: Container,
        color: '#c2410c',
        route: '/container-extensions',
        requiredAnyPermission: ['container-extensions.index'],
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
        id: 'clients',
        title: 'clients.title',
        description: 'clients.description',
        icon: Users,
        color: '#3b82f6',
        route: '/clients',
        hideFromRepresentativeDepartment: true,
    },
    {
        id: 'finance',
        title: 'finance.title',
        description: 'finance.description',
        icon: Wallet,
        color: '#0d9488',
        route: '/finance',
        hideFromFollowUpDepartment: true,
        requiredAnyPermission: [
            'shipment-charges.index',
            'shipment-charges.show',
            'payment-requests.index',
            'payment-requests.show',
            'payment-requests.update',
            'client-invoices.index',
            'client-invoices.store',
            'client-advances.index',
            'employee-advances.index',
            'general-expenses.index',
            'shipment-extra-services.index',
            'accounts-chart.index',
            'client-ledgers.index',
            'finance-settings.index',
            'financial-reports.trial-balance',
            'financial-reports.profit-loss',
            'financial-reports.balance-sheet',
        ],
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
        id: 'tasks',
        title: 'tasks.title',
        description: 'tasks.description',
        icon: CheckSquare,
        color: '#f97316',
        route: '/tasks',
        requiredAnyPermission: ['todos.my', 'todos.index', 'todos.store'],
    },
];
