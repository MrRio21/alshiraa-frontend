import type { LucideIcon } from 'lucide-react';
import { Ship, Anchor, Warehouse, Users, Building2, UserCheck, Handshake, GitBranch, ClipboardList, ClipboardCheck, Truck, Wallet, Settings, CheckSquare, UserCog, ShieldCheck, KeyRound, LayoutDashboard, ListTodo, Globe, MapPin, Route, FileText, Receipt, Tags, BarChart3, BookOpen, Landmark, Gauge, AlertTriangle, ScrollText, Briefcase, Container, } from 'lucide-react';
import { MANAGEMENT_DASHBOARD_VIEW, MANAGEMENT_EXCEPTIONS_VIEW, MANAGEMENT_WORKLOADS_VIEW, MANAGEMENT_AUDIT_VIEW, MANAGEMENT_ACCESS_CONTROL_VIEW, } from '@/features/management/constants/permissions';
export interface ModuleNavItem {
    path: string;
    label: string;
    icon: LucideIcon;
    /** Hide this item unless the user holds this permission (super-roles always pass). */
    permission?: string;
    /** Hide this item unless the user holds at least one listed permission. */
    anyPermissions?: string[];
    /**
     * Hide unless the session is representative department or a privileged role
     * (developer / super-admin / admin). Combined with permission checks.
     */
    requiresRepresentativeAccess?: boolean;
    /** Hide from representative-department employees (privileged roles still see it). */
    hideFromRepresentativeDepartment?: boolean;
    /** Hide from accounts-department employees (privileged roles still see it). */
    hideFromAccountsDepartment?: boolean;
    /** Hide from transport-department employees (privileged roles still see it). */
    hideFromTransportDepartment?: boolean;
    /** Hide from developer / super-admin / admin (personal work queues). */
    hideFromPrivilegedRoles?: boolean;
    /** Hide from developer / super-admin. Regular admin still sees the item. */
    hideFromSuperRoles?: boolean;
    /** Hide from follow-up department employees (privileged roles still see it). */
    hideFromFollowUpDepartment?: boolean;
}
export interface ModuleNavConfig {
    id: string;
    title: string;
    homeRoute: string;
    items: ModuleNavItem[];
}
export const MODULE_NAV_CONFIG: ModuleNavConfig[] = [
    {
        id: 'management',
        title: 'management.title',
        homeRoute: '/management',
        items: [
            {
                path: '/management',
                label: 'management.home',
                icon: Gauge,
                permission: MANAGEMENT_DASHBOARD_VIEW,
            },
            {
                path: '/management/exceptions',
                label: 'management.exceptions',
                icon: AlertTriangle,
                permission: MANAGEMENT_EXCEPTIONS_VIEW,
            },
            {
                path: '/management/workloads',
                label: 'management.workloads',
                icon: Users,
                permission: MANAGEMENT_WORKLOADS_VIEW,
            },
            {
                path: '/management/audit',
                label: 'management.audit',
                icon: ScrollText,
                permission: MANAGEMENT_AUDIT_VIEW,
            },
            {
                path: '/management/access-control',
                label: 'management.accessControl',
                icon: KeyRound,
                permission: MANAGEMENT_ACCESS_CONTROL_VIEW,
            },
        ],
    },
    {
        id: 'customs',
        title: 'customs.title',
        homeRoute: '/shipments',
        items: [
            {
                path: '/shipments',
                label: 'customs.allShipments',
                icon: Ship,
                permission: 'shipments.index',
            },
            {
                path: '/shipments/my',
                label: 'customs.myWork',
                icon: ClipboardCheck,
                permission: 'shipments.index',
                hideFromRepresentativeDepartment: true,
                hideFromAccountsDepartment: true,
                hideFromTransportDepartment: true,
                hideFromPrivilegedRoles: true,
            },
            {
                path: '/shipments/representative',
                label: 'customs.representative',
                icon: UserCheck,
                permission: 'shipments.index',
                requiresRepresentativeAccess: true,
            },
            {
                path: '/daily-updates',
                label: 'customs.dailyUpdates',
                icon: ClipboardList,
                permission: 'daily-updates.index',
                hideFromTransportDepartment: true,
            },
            {
                path: '/clearance/reports',
                label: 'customs.reports',
                icon: BarChart3,
                permission: 'shipments.index',
            },
        ],
    },
    {
        id: 'clients',
        title: 'clients.title',
        homeRoute: '/clients',
        items: [
            { path: '/clients', label: 'clients.clients', icon: Users, permission: 'clients.index' },
            {
                path: '/client-branches',
                label: 'clients.branches',
                icon: GitBranch,
                permission: 'sub-clients.index',
            },
            {
                path: '/contracts',
                label: 'clients.contracts',
                icon: FileText,
                permission: 'contracts.index',
            },
            { path: '/countries', label: 'clients.countries', icon: Globe, permission: 'countries.index' },
            { path: '/cities', label: 'clients.cities', icon: MapPin, permission: 'cities.index' },
            { path: '/ports', label: 'clients.ports', icon: Anchor, permission: 'ports.index' },
            { path: '/terminals', label: 'clients.terminals', icon: Warehouse, permission: 'terminals.index' },
            {
                path: '/shipping-lines',
                label: 'clients.shippingLines',
                icon: Ship,
                permission: 'shipping-lines.index',
            },
            {
                path: '/freight-forwarders',
                label: 'clients.freightForwarders',
                icon: Building2,
                permission: 'freight-forwarders.index',
            },
            { path: '/agents', label: 'clients.agents', icon: UserCheck, permission: 'agents.index' },
            { path: '/brokers', label: 'clients.brokers', icon: Handshake, permission: 'brokers.index' },
            { path: '/suppliers', label: 'clients.suppliers', icon: Building2, permission: 'suppliers.index' },
            {
                path: '/document-types',
                label: 'clients.documentTypes',
                icon: FileText,
                permission: 'document-types.index',
            },
            {
                path: '/charge-types',
                label: 'clients.chargeTypes',
                icon: Receipt,
                permission: 'shipment-charge-types.index',
            },
            {
                path: '/extra-service-types',
                label: 'clients.extraServiceTypes',
                icon: Briefcase,
                permission: 'shipment-extra-service-types.index',
            },
            {
                path: '/shipment-update-statuses',
                label: 'clients.shipmentUpdateStatuses',
                icon: Tags,
                permission: 'shipment-update-statuses.index',
            },
        ],
    },
    {
        id: 'transport',
        title: 'transport.title',
        homeRoute: '/transport',
        items: [
            { path: '/transport', label: 'transport.overview', icon: LayoutDashboard },
            {
                path: '/transport/work-queue',
                label: 'transport.workQueue',
                icon: ListTodo,
                permission: 'transport-work-queue.index',
            },
            {
                path: '/transport/orders',
                label: 'transport.orders',
                icon: ClipboardList,
                permission: 'transport-orders.index',
            },
            {
                path: '/transport/trips',
                label: 'transport.trips',
                icon: Route,
                permission: 'transport-trips.index',
            },
            {
                path: '/transport/carriers',
                label: 'transport.carriers',
                icon: Building2,
                permission: 'transport-carriers.index',
            },
            {
                path: '/transport/drivers',
                label: 'transport.drivers',
                icon: Users,
                permission: 'transport-drivers.index',
            },
            {
                path: '/transport/vehicles',
                label: 'transport.vehicles',
                icon: Truck,
                permission: 'transport-vehicles.index',
            },
        ],
    },
    {
        id: 'container-extensions',
        title: 'containerExtensions.title',
        homeRoute: '/container-extensions',
        items: [
            {
                path: '/container-extensions',
                label: 'containerExtensions.workspace',
                icon: Container,
                permission: 'container-extensions.index',
            },
        ],
    },
    {
        id: 'yards',
        title: 'yards.title',
        homeRoute: '/yards/dashboard',
        items: [
            {
                path: '/yards/dashboard',
                label: 'yards.overview',
                icon: LayoutDashboard,
                anyPermissions: ['yards.index', 'yard-entries.index'],
            },
            {
                path: '/yards',
                label: 'yards.yards',
                icon: Warehouse,
                permission: 'yards.index',
            },
            {
                path: '/yard-entries',
                label: 'yards.entries',
                icon: ClipboardList,
                permission: 'yard-entries.index',
            },
            {
                path: '/yard-service-rates',
                label: 'yards.rates',
                icon: Tags,
                permission: 'yard-service-rates.index',
            },
        ],
    },
    {
        id: 'finance',
        title: 'finance.title',
        homeRoute: '/finance',
        items: [
            {
                path: '/finance',
                label: 'finance.home',
                icon: Wallet,
                anyPermissions: [
                    'shipment-charges.index',
                    'shipment-charges.show',
                    'shipment-charges.store',
                    'shipment-charges.update',
                    'shipment-charges.destroy',
                    'payment-requests.index',
                    'payment-requests.show',
                    'payment-requests.store',
                    'payment-requests.update',
                    'client-invoices.index',
                    'client-invoices.show',
                    'client-invoices.store',
                    'client-advances.index',
                    'employee-advances.index',
                    'general-expenses.index',
                    'shipment-extra-services.index',
                    'transport-expenses.index',
                    'accounts-chart.index',
                    'client-ledgers.index',
                    'finance-settings.index',
                    'fiscal-years.preview',
                    'financial-reports.trial-balance',
                    'financial-reports.profit-loss',
                    'financial-reports.balance-sheet',
                    'financial-reports.account-statement',
                    'financial-reports.client-statement',
                    'financial-reports.clients',
                    'financial-reports.shipments',
                    'financial-reports.uninvoiced-fees',
                    'financial-reports.paid-returned-fees',
                    'financial-reports.vehicles',
                    'financial-reports.expenses',
                ],
            },
            {
                path: '/finance/payment-requests',
                label: 'finance.paymentRequests',
                icon: Receipt,
                permission: 'payment-requests.index',
            },
            {
                path: '/finance/invoices',
                label: 'finance.invoices',
                icon: FileText,
                anyPermissions: ['client-invoices.index', 'client-invoices.show'],
            },
            {
                path: '/finance/broker-commissions',
                label: 'finance.brokerCommissions',
                icon: Handshake,
                anyPermissions: ['client-invoices.index', 'client-invoices.collect'],
            },
            {
                path: '/finance/carrier-payables',
                label: 'finance.carrierPayables',
                icon: Truck,
                anyPermissions: ['carrier-payables.index', 'carrier-payables.show'],
            },
            {
                path: '/finance/invoicing',
                label: 'finance.invoicing',
                icon: FileText,
                anyPermissions: ['client-invoices.index', 'client-invoices.store'],
            },
            {
                path: '/finance/advances',
                label: 'finance.advances',
                icon: Wallet,
                anyPermissions: ['client-advances.index', 'client-advances.store'],
            },
            {
                path: '/finance/employee-advances',
                label: 'finance.employeeAdvances',
                icon: Wallet,
                anyPermissions: ['employee-advances.index', 'employee-advances.store'],
            },
            {
                path: '/finance/expenses',
                label: 'finance.expenses',
                icon: Receipt,
                anyPermissions: ['general-expenses.index', 'general-expenses.store'],
            },
            {
                path: '/finance/transport-expenses',
                label: 'finance.transportExpenses',
                icon: Truck,
                anyPermissions: ['transport-expenses.index', 'transport-expenses.show'],
            },
            {
                path: '/finance/extra-services',
                label: 'finance.extraServices',
                icon: Receipt,
                anyPermissions: ['shipment-extra-services.index', 'shipment-extra-services.store'],
            },
            {
                path: '/finance/accounts',
                label: 'finance.accounts',
                icon: Landmark,
                permission: 'accounts-chart.index',
            },
            {
                path: '/finance/opening-balances',
                label: 'finance.openingBalances',
                icon: Landmark,
                anyPermissions: ['opening-balances.index', 'opening-balances.store'],
            },
            {
                path: '/finance/ledgers',
                label: 'finance.ledgers',
                icon: BookOpen,
                permission: 'client-ledgers.index',
            },
            {
                path: '/finance/reports',
                label: 'finance.reports',
                icon: BarChart3,
                anyPermissions: [
                    'financial-reports.trial-balance',
                    'financial-reports.profit-loss',
                    'financial-reports.balance-sheet',
                    'financial-reports.account-statement',
                    'financial-reports.client-statement',
                    'financial-reports.clients',
                    'financial-reports.shipments',
                    'financial-reports.uninvoiced-fees',
                    'financial-reports.paid-returned-fees',
                    'financial-reports.vehicles',
                    'financial-reports.expenses',
                ],
            },
            {
                path: '/finance/settings',
                label: 'finance.settings',
                icon: Settings,
                anyPermissions: ['finance-settings.index', 'fiscal-years.preview', 'fiscal-years.close'],
            },
        ],
    },
    {
        id: 'admin',
        title: 'admin.title',
        homeRoute: '/admin',
        items: [
            { path: '/admin', label: 'admin.overview', icon: Settings },
            { path: '/users', label: 'admin.users', icon: UserCog, permission: 'users.index' },
            {
                path: '/roles',
                label: 'admin.roles',
                icon: ShieldCheck,
                permission: 'roles.index',
            },
            {
                path: '/permissions',
                label: 'admin.permissions',
                icon: KeyRound,
                permission: 'permissions.index',
            },
            {
                path: '/departments',
                label: 'admin.departments',
                icon: Building2,
                permission: 'departments.index',
            },
            {
                path: '/settings',
                label: 'admin.settings',
                icon: Settings,
                permission: 'company-settings.show',
                hideFromSuperRoles: true,
            },
        ],
    },
    {
        id: 'settings',
        title: 'settings.title',
        homeRoute: '/settings/company',
        items: [
            {
                path: '/settings/company',
                label: 'settings.company',
                icon: Building2,
                permission: 'company-settings.show',
                hideFromSuperRoles: true,
            },
        ],
    },
    {
        id: 'tasks',
        title: 'tasks.title',
        homeRoute: '/tasks',
        items: [
            {
                path: '/tasks',
                label: 'tasks.general',
                icon: CheckSquare,
                anyPermissions: ['todos.my', 'todos.index', 'todos.store'],
            },
        ],
    },
];
/** Longest-prefix match — e.g. /clients/5/edit → clients module */
const PATH_PREFIXES = MODULE_NAV_CONFIG.flatMap((module) => module.items.map((item) => ({ prefix: item.path, moduleId: module.id }))).sort((a, b) => b.prefix.length - a.prefix.length);
export function getModuleIdFromPath(pathname: string): string | null {
    const normalized = pathname.replace(/^\/(ar|en)(?=\/|$)/, '') || '/';
    const match = PATH_PREFIXES.find(({ prefix }) => normalized === prefix || normalized.startsWith(`${prefix}/`));
    return match?.moduleId ?? null;
}
const CLIENTS_PATH_PREFIXES = (MODULE_NAV_CONFIG.find((module) => module.id === 'clients')?.items ?? [])
    .map((item) => item.path)
    .sort((a, b) => b.length - a.length);
export function isClientsModulePath(pathname: string): boolean {
    const normalized = pathname.replace(/^\/(ar|en)(?=\/|$)/, '') || '/';
    return CLIENTS_PATH_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`));
}
export function getModuleNav(moduleId: string | null): ModuleNavConfig | null {
    if (!moduleId)
        return null;
    return MODULE_NAV_CONFIG.find((m) => m.id === moduleId) ?? null;
}
/** Filters out nav items the user lacks permission for (items with no `permission` are always visible). */
export function filterNavItemsByPermission(items: ModuleNavItem[], hasPermission: (permission: string) => boolean, hasAnyPermission: (permissions: string[]) => boolean, options?: {
    canAccessRepresentativeQueue?: boolean;
    hideMyShipmentsForRepresentative?: boolean;
    hideMyShipmentsForAccounts?: boolean;
    hideClearanceForTransport?: boolean;
    hideMyShipmentsForPrivileged?: boolean;
    hideForSuperRoles?: boolean;
    hideFromFollowUpDepartment?: boolean;
    hideMasterDataFromRepresentative?: boolean;
}): ModuleNavItem[] {
    return items.filter((item) => {
        if (item.hideFromRepresentativeDepartment && options?.hideMyShipmentsForRepresentative) {
            return false;
        }
        if (options?.hideMasterDataFromRepresentative && isClientsModulePath(item.path)) {
            return false;
        }
        if (item.hideFromAccountsDepartment && options?.hideMyShipmentsForAccounts) {
            return false;
        }
        if (item.hideFromTransportDepartment && options?.hideClearanceForTransport) {
            return false;
        }
        if (item.hideFromPrivilegedRoles && options?.hideMyShipmentsForPrivileged) {
            return false;
        }
        if (item.hideFromSuperRoles && options?.hideForSuperRoles) {
            return false;
        }
        if ((item.hideFromFollowUpDepartment || item.path.startsWith('/finance')) && options?.hideFromFollowUpDepartment) {
            return false;
        }
        if (item.requiresRepresentativeAccess) {
            return Boolean(options?.canAccessRepresentativeQueue);
        }
        if (item.permission && !hasPermission(item.permission))
            return false;
        if (item.anyPermissions && !hasAnyPermission(item.anyPermissions))
            return false;
        return true;
    });
}
