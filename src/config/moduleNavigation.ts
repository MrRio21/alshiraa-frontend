import type { LucideIcon } from 'lucide-react';
import { Anchor, LogOut, Container, Undo2, Warehouse, Users, UserRound, Building2, ClipboardList, Truck, Settings, CheckSquare, UserCog, ShieldCheck, KeyRound, LayoutDashboard, ListTodo, Globe, MapPin, Route, FileText, Layers, Gauge, AlertTriangle, ScrollText, Briefcase, ListOrdered, Calculator, Receipt, FolderTree, Wallet, Banknote, HandCoins, WalletCards, CalendarCheck, FileClock, BarChart3, Landmark, TrendingDown, Lock, Scale, ArrowLeftRight, NotebookPen, PieChart, PackageOpen, Fuel } from 'lucide-react';
import { MANAGEMENT_DASHBOARD_VIEW, MANAGEMENT_EXCEPTIONS_VIEW, MANAGEMENT_WORKLOADS_VIEW, MANAGEMENT_AUDIT_VIEW, MANAGEMENT_ACCESS_CONTROL_VIEW, SETTINGS_SHOW, } from '@/features/management/constants/permissions';
import { YARD_INVOICES_INDEX, YARD_RECEIPTS_INDEX, YARD_DEPOSITS_INDEX, YARD_VOUCHERS_INDEX, YARD_VOUCHERS_SALARY, YARD_PURCHASES_INDEX, YARD_TRANSFERS_INDEX, YARD_ACCOUNTS_INDEX, YARD_REPORTS, ACCOUNTS_INDEX, CLIENT_DEPOSITS_INDEX, PURCHASE_INVOICES_INDEX, FUEL_IMPORTS_INDEX, PAYMENT_VOUCHERS_INDEX, PAYMENT_VOUCHERS_SALARY, SHIPMENT_SERVICES_INDEX, CLIENT_INVOICES_INDEX, CLIENT_RECEIPTS_INDEX, FINANCIAL_REPORTS, VAT_SETTLEMENTS_INDEX, FIXED_ASSETS_INDEX, ZAKAT_TAX_INDEX, YEAR_CLOSE_INDEX, OPENING_BALANCES_INDEX, CASH_TRANSFERS_INDEX, GENERAL_RECEIPTS_INDEX, MANUAL_ENTRIES_INDEX, PROFIT_DISTRIBUTIONS_INDEX } from '@/features/accounting/constants/permissions';
import { YARD_CONTAINER_REPORTS } from '@/features/yard-reports/constants';
export interface ModuleNavItem {
    path: string;
    label: string;
    icon: LucideIcon;
    /** Hide this item unless the user holds this permission (super-roles always pass). */
    permission?: string;
    /** Hide this item unless the user holds at least one listed permission. */
    anyPermissions?: string[];
    /** Hide from accounts-department employees (privileged roles still see it). */
    hideFromAccountsDepartment?: boolean;
    /** Hide from transport-department employees (privileged roles still see it). */
    hideFromTransportDepartment?: boolean;
    /** Hide from developer / super-admin / admin (personal work queues). */
    hideFromPrivilegedRoles?: boolean;
    /** Hide from developer / super-admin. Regular admin still sees the item. */
    hideFromSuperRoles?: boolean;
    /** A collapsible group: its own `path` is only a key; it shows while one child is visible. */
    children?: ModuleNavItem[];
    /** The group stays closed, even on its own pages, and closes once a page is picked. */
    dropdown?: boolean;
    /** A small «جديد» marker shown while the keyed condition holds (see NavItemBadge). */
    badge?: 'expiring-contracts';
    /** Hide while there is one yard: the overview is that yard. */
    hideWithOneYard?: boolean;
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
        id: 'clients',
        title: 'clients.title',
        homeRoute: '/clients',
        items: [
            { path: '/clients', label: 'clients.clients', icon: Users, permission: 'clients.index' },
            {
                path: '/client-branches',
                label: 'clients.branches',
                icon: PackageOpen,
                permission: 'sub-clients.index',
            },
            {
                path: '/contracts',
                label: 'clients.contracts',
                icon: FileText,
                permission: 'contracts.index',
            },
            {
                path: '/carrier-contracts',
                label: 'clients.carrierContracts',
                icon: FileText,
                permission: 'carrier-contracts.index',
            },
            { path: '/countries', label: 'clients.countries', icon: Globe, permission: 'countries.index' },
            { path: '/cities', label: 'clients.cities', icon: MapPin, permission: 'cities.index' },
            { path: '/ports', label: 'clients.ports', icon: Anchor, permission: 'ports.index' },
            { path: '/suppliers', label: 'clients.suppliers', icon: Building2, permission: 'suppliers.index' },
            {
                path: '/transport/carriers',
                label: 'clients.transportSuppliers',
                icon: Building2,
                permission: 'transport-carriers.index',
            },
            {
                path: '/transport/drivers',
                label: 'clients.drivers',
                icon: Users,
                permission: 'transport-drivers.index',
            },
            {
                path: '/transport/driver-allowance-rates',
                label: 'clients.driverAllowance',
                icon: Route,
                permission: 'driver-allowance-rates.index',
            },
            {
                path: '/transport/vehicles',
                label: 'clients.vehicles',
                icon: Truck,
                permission: 'transport-vehicles.index',
            },
            {
                path: '/transport/trip-steps',
                label: 'clients.tripSteps',
                icon: ListOrdered,
                permission: 'transport-trip-steps.index',
            },
            {
                path: '/document-types',
                label: 'clients.documentTypes',
                icon: FileText,
                permission: 'document-types.index',
            },
            {
                path: '/services',
                label: 'clients.services',
                icon: Briefcase,
                permission: 'services.index',
            },
        ],
    },
    {
        id: 'transport',
        title: 'transport.title',
        homeRoute: '/transport/work-queue',
        items: [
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
                path: '/transport/empty-returns',
                label: 'transport.emptyReturns',
                icon: Undo2,
                permission: 'transport-empty-returns.index',
            },
        ],
    },
    {
        id: 'driver',
        title: 'driver.title',
        homeRoute: '/driver/trips',
        items: [
            { path: '/driver/trips', label: 'driver.myTrips', icon: Route, permission: 'driver-trips.index' },
        ],
    },
    {
        id: 'hr',
        title: 'hr.title',
        homeRoute: '/hr/employees',
        items: [
            { path: '/hr/employees', label: 'hr.employees', icon: Users, permission: 'employees.index' },
            { path: '/hr/advances', label: 'hr.advances', icon: HandCoins, permission: 'employee-advances.index' },
            { path: '/hr/salary-adjustments', label: 'hr.salaryAdjustments', icon: WalletCards, permission: 'salary-adjustments.index' },
            { path: '/hr/contracts/expiring', label: 'hr.expiringContracts', icon: FileClock, permission: 'employee-contracts.index', badge: 'expiring-contracts' },
            { path: '/hr/job-titles', label: 'hr.jobTitles', icon: Briefcase, permission: 'job-titles.index' },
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
                hideWithOneYard: true,
            },
            {
                path: '/yard-entries',
                label: 'yards.entries',
                icon: ClipboardList,
                permission: 'yard-entries.index',
            },
            {
                path: '/yard-exits',
                label: 'yards.exits',
                icon: LogOut,
                permission: 'yard-exits.index',
            },
            {
                path: '/yard-container-reports',
                label: 'yards.containerReports',
                icon: BarChart3,
                anyPermissions: YARD_CONTAINER_REPORTS,
            },
            {
                path: '#yard-accounts',
                label: 'yards.accounts',
                dropdown: true,
                icon: Calculator,
                children: [
                    {
                        path: '/accounting/yard-invoices',
                        label: 'yards.invoices',
                        icon: FileText,
                        permission: YARD_INVOICES_INDEX,
                    },
                    {
                        path: '/accounting/yard-receipts',
                        label: 'yards.receipts',
                        icon: HandCoins,
                        anyPermissions: [YARD_RECEIPTS_INDEX, YARD_DEPOSITS_INDEX],
                    },
                    {
                        path: '/accounting/yard-vouchers',
                        label: 'yards.vouchers',
                        icon: Wallet,
                        permission: YARD_VOUCHERS_INDEX,
                    },
                    {
                        path: '/accounting/yard-payroll',
                        label: 'yards.payroll',
                        icon: CalendarCheck,
                        permission: YARD_VOUCHERS_SALARY,
                    },
                    {
                        path: '/accounting/yard-purchases',
                        label: 'yards.purchases',
                        icon: Receipt,
                        permission: YARD_PURCHASES_INDEX,
                    },
                    {
                        path: '/accounting/yard-transfers',
                        label: 'yards.transfers',
                        icon: ArrowLeftRight,
                        permission: YARD_TRANSFERS_INDEX,
                    },
                    {
                        path: '/accounting/yard-chart',
                        label: 'yards.chart',
                        icon: FolderTree,
                        permission: YARD_ACCOUNTS_INDEX,
                    },
                    {
                        path: '/accounting/yard-reports',
                        label: 'yards.reports',
                        icon: BarChart3,
                        anyPermissions: YARD_REPORTS,
                    },
                ],
            },
            {
                path: '/yard-clients',
                label: 'yards.clients',
                icon: Users,
                anyPermissions: ['clients.index', 'yard-clients.index'],
            },
            {
                path: '/yard-walk-ins',
                label: 'yards.walkIns',
                icon: UserRound,
                permission: 'yard-entries.index',
            },
            {
                path: '/yard-suppliers',
                label: 'yards.suppliers',
                icon: Building2,
                anyPermissions: ['suppliers.index', 'yard-suppliers.index'],
            },
            {
                path: '/yard-container-types',
                label: 'yards.containerTypes',
                icon: Container,
                permission: 'yard-container-types.index',
            },
            {
                path: '/yard-services',
                label: 'yards.services',
                icon: Layers,
                permission: 'yard-services.index',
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
                permission: SETTINGS_SHOW,
                hideFromSuperRoles: true,
            },
        ],
    },
    {
        id: 'accounting',
        title: 'accounting.title',
        homeRoute: '/accounting/shipments',
        items: [
            {
                path: '/accounting/shipments',
                label: 'accounting.shipmentServices',
                icon: Receipt,
                permission: SHIPMENT_SERVICES_INDEX,
            },
            {
                path: '/accounting/client-invoices',
                label: 'accounting.clientInvoices',
                icon: FileText,
                permission: CLIENT_INVOICES_INDEX,
            },
            {
                path: '/accounting/client-receipts',
                label: 'accounting.clientReceipts',
                icon: HandCoins,
                anyPermissions: [CLIENT_RECEIPTS_INDEX, CLIENT_DEPOSITS_INDEX, GENERAL_RECEIPTS_INDEX],
            },
            {
                path: '#accounting-expenses',
                label: 'accounting.expenses',
                icon: Banknote,
                children: [
                    {
                        path: '/accounting/purchase-invoices',
                        label: 'accounting.purchaseInvoices',
                        icon: FileText,
                        permission: PURCHASE_INVOICES_INDEX,
                    },
                    {
                        path: '/accounting/fuel-imports',
                        label: 'accounting.fuelImports',
                        icon: Fuel,
                        permission: FUEL_IMPORTS_INDEX,
                    },
                    {
                        path: '/accounting/payment-vouchers',
                        label: 'accounting.paymentVouchers',
                        icon: Wallet,
                        permission: PAYMENT_VOUCHERS_INDEX,
                    },
                    {
                        path: '/accounting/payroll',
                        label: 'accounting.payroll',
                        icon: CalendarCheck,
                        permission: PAYMENT_VOUCHERS_SALARY,
                    },
                ],
            },
            {
                path: '/accounting/cash-transfers',
                label: 'accounting.cashTransfers',
                icon: ArrowLeftRight,
                permission: CASH_TRANSFERS_INDEX,
            },
            {
                path: '/accounting/manual-entries',
                label: 'accounting.manualEntries',
                icon: NotebookPen,
                permission: MANUAL_ENTRIES_INDEX,
            },
            {
                path: '/accounting/profit-distributions',
                label: 'accounting.profitDistributions',
                icon: PieChart,
                permission: PROFIT_DISTRIBUTIONS_INDEX,
            },
            {
                path: '/accounting/accounts',
                label: 'accounting.chartOfAccounts',
                icon: FolderTree,
                permission: ACCOUNTS_INDEX,
            },
            {
                path: '/accounting/financial-reports',
                label: 'accounting.financialReports',
                icon: BarChart3,
                anyPermissions: FINANCIAL_REPORTS,
            },
            {
                path: '/accounting/taxes',
                label: 'accounting.taxes',
                icon: Landmark,
                anyPermissions: [VAT_SETTLEMENTS_INDEX, ZAKAT_TAX_INDEX],
            },
            {
                path: '/accounting/fixed-assets',
                label: 'accounting.fixedAssets',
                icon: Building2,
                permission: FIXED_ASSETS_INDEX,
            },
            {
                path: '/accounting/depreciation',
                label: 'accounting.depreciation',
                icon: TrendingDown,
                permission: FIXED_ASSETS_INDEX,
            },
            {
                path: '/accounting/year-close',
                label: 'accounting.yearClose',
                icon: Lock,
                permission: YEAR_CLOSE_INDEX,
            },
            {
                path: '/accounting/opening-balances',
                label: 'accounting.openingBalances',
                icon: Scale,
                permission: OPENING_BALANCES_INDEX,
            },
        ],
    },
    {
        id: 'app-settings',
        title: 'appSettings.title',
        homeRoute: '/settings/company',
        items: [
            {
                path: '/settings/company',
                label: 'appSettings.company',
                icon: Building2,
                permission: SETTINGS_SHOW,
            },
            {
                path: '/settings/accounting',
                label: 'appSettings.accounting',
                icon: Calculator,
                permission: SETTINGS_SHOW,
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
const PATH_PREFIXES = MODULE_NAV_CONFIG.flatMap((module) => module.items.flatMap((item) => [item, ...(item.children ?? [])]).filter((item) => !item.path.startsWith('#')).map((item) => ({ prefix: item.path, moduleId: module.id }))).sort((a, b) => b.prefix.length - a.prefix.length);
export function getModuleIdFromPath(pathname: string): string | null {
    const normalized = pathname.replace(/^\/(ar|en)(?=\/|$)/, '') || '/';
    const match = PATH_PREFIXES.find(({ prefix }) => normalized === prefix || normalized.startsWith(`${prefix}/`));
    return match?.moduleId ?? null;
}
export function getModuleNav(moduleId: string | null): ModuleNavConfig | null {
    if (!moduleId)
        return null;
    return MODULE_NAV_CONFIG.find((m) => m.id === moduleId) ?? null;
}
/** Filters out nav items the user lacks permission for (items with no `permission` are always visible). */
export function filterNavItemsByPermission(items: ModuleNavItem[], hasPermission: (permission: string) => boolean, hasAnyPermission: (permissions: string[]) => boolean, options?: {
    hideMyShipmentsForAccounts?: boolean;
    hideClearanceForTransport?: boolean;
    hideMyShipmentsForPrivileged?: boolean;
    hideForSuperRoles?: boolean;
    hasOneYard?: boolean;
}): ModuleNavItem[] {
    return items.flatMap((item) => {
        if (!item.children)
            return [item];
        const children = filterNavItemsByPermission(item.children, hasPermission, hasAnyPermission, options);
        return children.length > 0 ? [{ ...item, children }] : [];
    }).filter((item) => {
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
        if (item.hideWithOneYard && options?.hasOneYard) {
            return false;
        }
        if (item.permission && !hasPermission(item.permission))
            return false;
        if (item.anyPermissions && !hasAnyPermission(item.anyPermissions))
            return false;
        return true;
    });
}
