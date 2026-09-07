import { Routes, Route, Navigate, useParams } from 'react-router-dom'
import { ProtectedRoute } from './routeGuards'
import { LoginPage } from '@/features/auth/components/LoginPage'
import { ProfilePage } from '@/features/auth/components/ProfilePage'
import { AppShell } from '@/components/layout/AppShell'
import DashboardPage from '@/features/dashboard/pages/DashboardPage'
import { ShipmentsPage } from '@/features/shipments/components/ShipmentsPage'
import { MyShipmentsPage } from '@/features/shipments/components/MyShipmentsPage'
import { MyEntryShipmentWorkspacePage } from '@/features/shipments/components/MyEntryShipmentWorkspacePage'
import { MyFollowUpShipmentWorkspacePage } from '@/features/shipments/components/MyFollowUpShipmentWorkspacePage'
import { RepresentativeAccessGuard } from '@/features/shipments/components/representative/RepresentativeAccessGuard'
import { HideMyShipmentsForRepresentative } from '@/features/shipments/components/representative/HideMyShipmentsForRepresentative'
import { HideClearanceOperationsFromTransport } from '@/features/shipments/components/HideClearanceOperationsFromTransport'
import { RepresentativeQueuePage } from '@/features/shipments/components/representative/RepresentativeQueuePage'
import { RepresentativeShipmentPage } from '@/features/shipments/components/representative/RepresentativeShipmentPage'
import { ClearanceReportsPage } from '@/features/shipments/components/ClearanceReportsPage'
import { ShipmentDetailPage } from '@/features/shipments/components/ShipmentDetailPage'
import { ShipmentFormPage } from '@/features/shipments/components/ShipmentFormPage'
import DailyUpdatesPage from '@/features/daily-updates/components/DailyUpdatesPage'
import { ContractsListPage } from '@/features/contracts/components/ContractsListPage'
import { ContractFormPage } from '@/features/contracts/components/ContractFormPage'
import { ContractDetailPage } from '@/features/contracts/components/ContractDetailPage'
import { ClientsListPage } from '@/features/clients/components/ClientsListPage'
import { ClientFormPage } from '@/features/clients/components/ClientFormPage'
import { ClientDetailPage } from '@/features/clients/components/ClientDetailPage'
import { ClientBranchesListPage } from '@/features/client-branches/components/ClientBranchesListPage'
import { ClientBranchFormPage } from '@/features/client-branches/components/ClientBranchFormPage'
import { ClientBranchDetailPage } from '@/features/client-branches/components/ClientBranchDetailPage'
import { CountriesListPage } from '@/features/countries/components/CountriesListPage'
import { CountryFormPage } from '@/features/countries/components/CountryFormPage'
import { CitiesListPage } from '@/features/cities/components/CitiesListPage'
import { CityFormPage } from '@/features/cities/components/CityFormPage'
import { DepartmentsListPage } from '@/features/departments/components/DepartmentsListPage'
import { DepartmentFormPage } from '@/features/departments/components/DepartmentFormPage'
import { AgentsListPage } from '@/features/agents/components/AgentsListPage'
import { AgentFormPage } from '@/features/agents/components/AgentFormPage'
import { AgentDetailPage } from '@/features/agents/components/AgentDetailPage'
import { FinancePage } from '@/features/finance/components/FinancePage'
import { PaymentRequestsPage } from '@/features/finance/components/PaymentRequestsPage'
import { ConfirmPaymentPage } from '@/features/finance/components/ConfirmPaymentPage'
import { TransportInvoiceOrderPage } from '@/features/finance/components/TransportInvoiceOrderPage'
import { IssueClearanceInvoicePage } from '@/features/finance/components/IssueClearanceInvoicePage'
import { ShipmentInvoicingBoardPage } from '@/features/finance/components/ShipmentInvoicingBoardPage'
import { ClientInvoicesPage } from '@/features/finance/components/ClientInvoicesPage'
import { ClientInvoiceDetailPage } from '@/features/finance/components/ClientInvoiceDetailPage'
import { ClientAdvancesPage } from '@/features/finance/components/ClientAdvancesPage'
import { EmployeeAdvancesPage } from '@/features/finance/components/EmployeeAdvancesPage'
import { GeneralExpensesPage } from '@/features/finance/components/GeneralExpensesPage'
import { CreatePaymentVoucherPage } from '@/features/finance/components/CreatePaymentVoucherPage'
import { AccountsChartPage } from '@/features/finance/components/AccountsChartPage'
import { ClientLedgerPage } from '@/features/finance/components/ClientLedgerPage'
import { FinancialReportsPage } from '@/features/finance/components/reports/FinancialReportsPage'
import { FinanceSettingsPage } from '@/features/finance/components/FinanceSettingsPage'
import { FINANCE_HUB_PERMISSIONS } from '@/features/finance/constants/finance.constants'
import { SuppliersListPage } from '@/features/suppliers/components/SuppliersListPage'
import { SupplierFormPage } from '@/features/suppliers/components/SupplierFormPage'
import { PortsListPage } from '@/features/ports/components/PortsListPage'
import { PortFormPage } from '@/features/ports/components/PortFormPage'
import { TerminalsListPage } from '@/features/terminals/components/TerminalsListPage'
import { TerminalFormPage } from '@/features/terminals/components/TerminalFormPage'
import { FreightForwardersListPage } from '@/features/freight-forwarders/components/FreightForwardersListPage'
import { FreightForwarderFormPage } from '@/features/freight-forwarders/components/FreightForwarderFormPage'
import { ShippingLinesListPage } from '@/features/shipping-lines/components/ShippingLinesListPage'
import { ShippingLineFormPage } from '@/features/shipping-lines/components/ShippingLineFormPage'
import { DocumentTypesListPage } from '@/features/document-types/components/DocumentTypesListPage'
import { DocumentTypeFormPage } from '@/features/document-types/components/DocumentTypeFormPage'
import { ChargeTypesListPage } from '@/features/charge-types/components/ChargeTypesListPage'
import { ChargeTypeFormPage } from '@/features/charge-types/components/ChargeTypeFormPage'
import { ShipmentUpdateStatusesListPage } from '@/features/shipment-update-statuses/components/ShipmentUpdateStatusesListPage'
import { ShipmentUpdateStatusFormPage } from '@/features/shipment-update-statuses/components/ShipmentUpdateStatusFormPage'
import { UsersPage } from '@/features/users/components/UsersPage'
import { UserCreatePage } from '@/features/users/components/UserCreatePage'
import { UserEditPage } from '@/features/users/components/UserEditPage'
import { UserDetailPage } from '@/features/users/components/UserDetailPage'
import { RolesPage } from '@/features/roles/components/RolesPage'
import { RoleFormPage } from '@/features/roles/components/RoleFormPage'
import { RoleDetailPage } from '@/features/roles/components/RoleDetailPage'
import { PermissionsPage } from '@/features/permissions/components/PermissionsPage'
import { UnauthorizedPage } from '@/components/UnauthorizedPage'
import TransportPage from '@/features/transport/components/TransportPage'
import { TransportWorkQueuePage } from '@/features/transport/components/work-queue/TransportWorkQueuePage'
import { CarriersListPage } from '@/features/transport/components/carriers/CarriersListPage'
import { CarrierFormPage } from '@/features/transport/components/carriers/CarrierFormPage'
import { CarrierDetailPage } from '@/features/transport/components/carriers/CarrierDetailPage'
import { DriversListPage } from '@/features/transport/components/drivers/DriversListPage'
import { DriverFormPage } from '@/features/transport/components/drivers/DriverFormPage'
import { DriverDetailPage } from '@/features/transport/components/drivers/DriverDetailPage'
import { VehiclesListPage } from '@/features/transport/components/vehicles/VehiclesListPage'
import { VehicleFormPage } from '@/features/transport/components/vehicles/VehicleFormPage'
import { VehicleDetailPage } from '@/features/transport/components/vehicles/VehicleDetailPage'
import { TransportOrdersListPage } from '@/features/transport/components/orders/TransportOrdersListPage'
import { CreateTransportOrderFromShipmentPage } from '@/features/transport/components/orders/CreateTransportOrderFromShipmentPage'
import { TransportOrderDetailsPage } from '@/features/transport/components/orders/TransportOrderDetailsPage'
import { TransportTripsListPage } from '@/features/transport/components/trips/TransportTripsListPage'
import { TransportTripCreatePage } from '@/features/transport/components/trips/TransportTripCreatePage'
import { TransportTripDetailsPage } from '@/features/transport/components/trips/TransportTripDetailsPage'
import { TransportContainerWorkspacePage } from '@/features/transport/components/container-workspace/TransportContainerWorkspacePage'
import { YardsListPage } from '@/features/yards/components/YardsListPage'
import { YardFormPage } from '@/features/yards/components/YardFormPage'
import { YardDetailPage } from '@/features/yards/components/YardDetailPage'
import { YardEntriesListPage } from '@/features/yard-entries/components/YardEntriesListPage'
import { YardEntryFormPage } from '@/features/yard-entries/components/YardEntryFormPage'
import { YardEntryDetailPage } from '@/features/yard-entries/components/YardEntryDetailPage'
import { YardInboundPage } from '@/features/yard-entries/components/YardInboundPage'
import { YardOutboundPage } from '@/features/yard-entries/components/YardOutboundPage'
import { YardDashboardPage } from '@/features/yards/components/dashboard/YardDashboardPage'
import { YardServiceRatesPage } from '@/features/yard-service-rates/components/YardServiceRatesPage'
import AdminPage from '@/features/admin/components/AdminPage'
import TasksPage from '@/features/tasks/components/TasksPage'
import { NotificationsPage } from '@/features/notifications/components/NotificationsPage'
import { CompanySettingsPage } from '@/features/company-settings/components/CompanySettingsPage'
import { CommandCenterPage } from '@/features/management/components/CommandCenterPage'
import { ExceptionsPage } from '@/features/management/components/ExceptionsPage'
import { WorkloadsPage } from '@/features/management/components/WorkloadsPage'
import { AuditPage } from '@/features/management/components/AuditPage'
import { AccessControlPage } from '@/features/management/components/AccessControlPage'
import { AccessControlUserPage } from '@/features/management/components/AccessControlUserPage'
import {
  MANAGEMENT_DASHBOARD_VIEW,
  MANAGEMENT_EXCEPTIONS_VIEW,
  MANAGEMENT_WORKLOADS_VIEW,
  MANAGEMENT_AUDIT_VIEW,
  MANAGEMENT_ACCESS_CONTROL_VIEW,
  MANAGEMENT_ACCESS_CONTROL_USER_VIEW,
} from '@/features/management/constants/permissions'

function RedirectToTransportOrder() {
  const { id } = useParams()
  return <Navigate to={id ? `/transport/orders/${id}` : '/transport/orders'} replace />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route
          path="shipments/create"
          element={
            <ProtectedRoute requiredPermission="shipments.store">
              <HideClearanceOperationsFromTransport>
                <ShipmentFormPage />
              </HideClearanceOperationsFromTransport>
            </ProtectedRoute>
          }
        />
        <Route
          path="shipments/my"
          element={
            <ProtectedRoute requiredPermission="shipments.index">
              <HideMyShipmentsForRepresentative>
                <MyShipmentsPage />
              </HideMyShipmentsForRepresentative>
            </ProtectedRoute>
          }
        />
        <Route
          path="shipments/my/follow-up/:id"
          element={
            <ProtectedRoute requiredPermission="shipments.show">
              <HideMyShipmentsForRepresentative>
                <MyFollowUpShipmentWorkspacePage />
              </HideMyShipmentsForRepresentative>
            </ProtectedRoute>
          }
        />
        <Route
          path="shipments/my/:id"
          element={
            <ProtectedRoute requiredPermission="shipments.show">
              <HideMyShipmentsForRepresentative>
                <MyEntryShipmentWorkspacePage />
              </HideMyShipmentsForRepresentative>
            </ProtectedRoute>
          }
        />
        <Route
          path="shipments/representative"
          element={
            <ProtectedRoute>
              <RepresentativeAccessGuard requiredPermission="shipments.index">
                <RepresentativeQueuePage />
              </RepresentativeAccessGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="shipments/representative/:id"
          element={
            <ProtectedRoute>
              <RepresentativeAccessGuard requiredPermission="shipments.show">
                <RepresentativeShipmentPage />
              </RepresentativeAccessGuard>
            </ProtectedRoute>
          }
        />
        <Route
          path="shipments/:id/edit"
          element={
            <ProtectedRoute requiredPermission="shipments.update">
              <HideClearanceOperationsFromTransport>
                <ShipmentFormPage />
              </HideClearanceOperationsFromTransport>
            </ProtectedRoute>
          }
        />
        <Route
          path="shipments/:id"
          element={
            <ProtectedRoute requiredPermission="shipments.show">
              <ShipmentDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="shipments"
          element={
            <ProtectedRoute requiredPermission="shipments.index">
              <ShipmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="clearance/reports"
          element={
            <ProtectedRoute requiredPermission="shipments.index">
              <ClearanceReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="daily-updates"
          element={
            <ProtectedRoute requiredPermission="daily-updates.index">
              <HideClearanceOperationsFromTransport>
                <DailyUpdatesPage />
              </HideClearanceOperationsFromTransport>
            </ProtectedRoute>
          }
        />
        <Route
          path="contracts/create"
          element={
            <ProtectedRoute requiredPermission="contracts.store">
              <ContractFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="contracts/:id/edit"
          element={
            <ProtectedRoute requiredPermission="contracts.update">
              <ContractFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="contracts/:id"
          element={
            <ProtectedRoute requiredPermission="contracts.show">
              <ContractDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="contracts"
          element={
            <ProtectedRoute requiredPermission="contracts.index">
              <ContractsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="clients/create"
          element={
            <ProtectedRoute requiredPermission="clients.store">
              <ClientFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="clients/:id/edit"
          element={
            <ProtectedRoute requiredPermission="clients.update">
              <ClientFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="clients/:id"
          element={
            <ProtectedRoute requiredPermission="clients.show">
              <ClientDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="clients"
          element={
            <ProtectedRoute requiredPermission="clients.index">
              <ClientsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="client-branches/create"
          element={
            <ProtectedRoute requiredPermission="sub-clients.store">
              <ClientBranchFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="client-branches/:id/edit"
          element={
            <ProtectedRoute requiredPermission="sub-clients.update">
              <ClientBranchFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="client-branches/:id"
          element={
            <ProtectedRoute requiredPermission="sub-clients.show">
              <ClientBranchDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="client-branches"
          element={
            <ProtectedRoute requiredPermission="sub-clients.index">
              <ClientBranchesListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="countries/create"
          element={
            <ProtectedRoute requiredPermission="countries.store">
              <CountryFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="countries/:id/edit"
          element={
            <ProtectedRoute requiredPermission="countries.update">
              <CountryFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="countries"
          element={
            <ProtectedRoute requiredPermission="countries.index">
              <CountriesListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="cities/create"
          element={
            <ProtectedRoute requiredPermission="cities.store">
              <CityFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="cities/:id/edit"
          element={
            <ProtectedRoute requiredPermission="cities.update">
              <CityFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="cities"
          element={
            <ProtectedRoute requiredPermission="cities.index">
              <CitiesListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="departments/create"
          element={
            <ProtectedRoute requiredPermission="departments.store">
              <DepartmentFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="departments/:id/edit"
          element={
            <ProtectedRoute requiredAllPermissions={['departments.show', 'departments.update']}>
              <DepartmentFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="departments"
          element={
            <ProtectedRoute requiredPermission="departments.index">
              <DepartmentsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="management/exceptions"
          element={
            <ProtectedRoute requiredPermission={MANAGEMENT_EXCEPTIONS_VIEW}>
              <ExceptionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="management/workloads"
          element={
            <ProtectedRoute requiredPermission={MANAGEMENT_WORKLOADS_VIEW}>
              <WorkloadsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="management/audit"
          element={
            <ProtectedRoute requiredPermission={MANAGEMENT_AUDIT_VIEW}>
              <AuditPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="management/access-control/users/:id"
          element={
            <ProtectedRoute requiredPermission={MANAGEMENT_ACCESS_CONTROL_USER_VIEW}>
              <AccessControlUserPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="management/access-control"
          element={
            <ProtectedRoute requiredPermission={MANAGEMENT_ACCESS_CONTROL_VIEW}>
              <AccessControlPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="management"
          element={
            <ProtectedRoute requiredPermission={MANAGEMENT_DASHBOARD_VIEW}>
              <CommandCenterPage />
            </ProtectedRoute>
          }
        />
        <Route path="profile" element={<ProfilePage />} />
        <Route
          path="agents/create"
          element={
            <ProtectedRoute requiredPermission="agents.store">
              <AgentFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="agents/:id/edit"
          element={
            <ProtectedRoute requiredPermission="agents.update">
              <AgentFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="agents/:id"
          element={
            <ProtectedRoute requiredPermission="agents.show">
              <AgentDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="agents"
          element={
            <ProtectedRoute requiredPermission="agents.index">
              <AgentsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance"
          element={
            <ProtectedRoute
              requiredAnyPermission={[
                'shipment-charges.index',
                'shipment-charges.show',
                'shipment-charges.store',
                'shipment-charges.update',
                'shipment-charges.destroy',
                ...FINANCE_HUB_PERMISSIONS,
              ]}
            >
              <FinancePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/payment-requests/confirm"
          element={
            <ProtectedRoute requiredPermission="payment-requests.update">
              <ConfirmPaymentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/payment-requests"
          element={
            <ProtectedRoute requiredPermission="payment-requests.index">
              <PaymentRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/invoices/:id"
          element={
            <ProtectedRoute requiredPermission="client-invoices.show">
              <ClientInvoiceDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/invoices"
          element={
            <ProtectedRoute requiredPermission="client-invoices.index">
              <ClientInvoicesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/advances"
          element={
            <ProtectedRoute
              requiredAnyPermission={['client-advances.index', 'client-advances.store']}
            >
              <ClientAdvancesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/employee-advances"
          element={
            <ProtectedRoute
              requiredAnyPermission={['employee-advances.index', 'employee-advances.store']}
            >
              <EmployeeAdvancesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/expenses/create"
          element={
            <ProtectedRoute requiredPermission="general-expenses.store">
              <CreatePaymentVoucherPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/expenses"
          element={
            <ProtectedRoute
              requiredAnyPermission={['general-expenses.index', 'general-expenses.store']}
            >
              <GeneralExpensesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/accounts"
          element={
            <ProtectedRoute requiredPermission="accounts-chart.index">
              <AccountsChartPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/ledgers"
          element={
            <ProtectedRoute requiredPermission="client-ledgers.index">
              <ClientLedgerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/reports"
          element={
            <ProtectedRoute
              requiredAnyPermission={[
                'financial-reports.trial-balance',
                'financial-reports.profit-loss',
                'financial-reports.balance-sheet',
                'financial-reports.account-statement',
                'financial-reports.client-statement',
              ]}
            >
              <FinancialReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/settings"
          element={
            <ProtectedRoute
              requiredAnyPermission={[
                'finance-settings.index',
                'fiscal-years.preview',
                'fiscal-years.close',
              ]}
            >
              <FinanceSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/invoicing"
          element={
            <ProtectedRoute
              requiredAnyPermission={['client-invoices.index', 'client-invoices.store']}
            >
              <ShipmentInvoicingBoardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/clearance-invoices/issue/:shipmentId"
          element={
            <ProtectedRoute requiredPermission="client-invoices.store">
              <IssueClearanceInvoicePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/clearance-invoices"
          element={<Navigate to="/finance/invoicing" replace />}
        />
        <Route
          path="finance/combined-invoices"
          element={<Navigate to="/finance/invoicing" replace />}
        />
        <Route
          path="finance/transport-invoices/:orderId"
          element={
            <ProtectedRoute
              requiredAnyPermission={['client-invoices.index', 'client-invoices.store']}
            >
              <TransportInvoiceOrderPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/transport-invoices"
          element={<Navigate to="/finance/invoicing" replace />}
        />
        <Route
          path="suppliers/create"
          element={
            <ProtectedRoute requiredPermission="suppliers.store">
              <SupplierFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="suppliers/:id/edit"
          element={
            <ProtectedRoute requiredPermission="suppliers.update">
              <SupplierFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="suppliers"
          element={
            <ProtectedRoute requiredPermission="suppliers.index">
              <SuppliersListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="ports/create"
          element={
            <ProtectedRoute requiredPermission="ports.store">
              <PortFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="ports/:id/edit"
          element={
            <ProtectedRoute requiredPermission="ports.update">
              <PortFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="ports"
          element={
            <ProtectedRoute requiredPermission="ports.index">
              <PortsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="terminals/create"
          element={
            <ProtectedRoute requiredPermission="terminals.store">
              <TerminalFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="terminals/:id/edit"
          element={
            <ProtectedRoute requiredPermission="terminals.update">
              <TerminalFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="terminals"
          element={
            <ProtectedRoute requiredPermission="terminals.index">
              <TerminalsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="freight-forwarders/create"
          element={
            <ProtectedRoute requiredPermission="freight-forwarders.store">
              <FreightForwarderFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="freight-forwarders/:id/edit"
          element={
            <ProtectedRoute requiredPermission="freight-forwarders.update">
              <FreightForwarderFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="freight-forwarders"
          element={
            <ProtectedRoute requiredPermission="freight-forwarders.index">
              <FreightForwardersListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="shipping-lines/create"
          element={
            <ProtectedRoute requiredPermission="shipping-lines.store">
              <ShippingLineFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="shipping-lines/:id/edit"
          element={
            <ProtectedRoute requiredPermission="shipping-lines.update">
              <ShippingLineFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="shipping-lines"
          element={
            <ProtectedRoute requiredPermission="shipping-lines.index">
              <ShippingLinesListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="document-types/create"
          element={
            <ProtectedRoute requiredPermission="document-types.store">
              <DocumentTypeFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="document-types/:id/edit"
          element={
            <ProtectedRoute requiredPermission="document-types.update">
              <DocumentTypeFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="document-types"
          element={
            <ProtectedRoute requiredPermission="document-types.index">
              <DocumentTypesListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="charge-types/create"
          element={
            <ProtectedRoute requiredPermission="shipment-charge-types.store">
              <ChargeTypeFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="charge-types/:id/edit"
          element={
            <ProtectedRoute requiredPermission="shipment-charge-types.update">
              <ChargeTypeFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="charge-types"
          element={
            <ProtectedRoute requiredPermission="shipment-charge-types.index">
              <ChargeTypesListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="shipment-update-statuses/create"
          element={
            <ProtectedRoute requiredPermission="shipment-update-statuses.store">
              <ShipmentUpdateStatusFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="shipment-update-statuses/:id/edit"
          element={
            <ProtectedRoute requiredPermission="shipment-update-statuses.update">
              <ShipmentUpdateStatusFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="shipment-update-statuses"
          element={
            <ProtectedRoute requiredPermission="shipment-update-statuses.index">
              <ShipmentUpdateStatusesListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="users/create"
          element={
            <ProtectedRoute requiredPermission="auth.register">
              <UserCreatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="users/:id/edit"
          element={
            <ProtectedRoute requiredPermission="users.update">
              <UserEditPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="users/:id"
          element={
            <ProtectedRoute requiredPermission="users.show">
              <UserDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="users"
          element={
            <ProtectedRoute requiredPermission="users.index">
              <UsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="roles/create"
          element={
            <ProtectedRoute requiredPermission="roles.store">
              <RoleFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="roles/:id/edit"
          element={
            <ProtectedRoute requiredPermission="roles.update">
              <RoleFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="roles/:id"
          element={
            <ProtectedRoute requiredPermission="roles.show">
              <RoleDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="roles"
          element={
            <ProtectedRoute requiredPermission="roles.index">
              <RolesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="permissions"
          element={
            <ProtectedRoute requiredPermission="permissions.index">
              <PermissionsPage />
            </ProtectedRoute>
          }
        />
        <Route path="customs" element={<Navigate to="/shipments" replace />} />
        <Route
          path="transport/carriers/create"
          element={
            <ProtectedRoute requiredPermission="transport-carriers.store">
              <CarrierFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/carriers/:id/edit"
          element={
            <ProtectedRoute requiredPermission="transport-carriers.update">
              <CarrierFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/carriers/:id"
          element={
            <ProtectedRoute requiredPermission="transport-carriers.show">
              <CarrierDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/carriers"
          element={
            <ProtectedRoute requiredPermission="transport-carriers.index">
              <CarriersListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/drivers/create"
          element={
            <ProtectedRoute requiredPermission="transport-drivers.store">
              <DriverFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/drivers/:id/edit"
          element={
            <ProtectedRoute requiredPermission="transport-drivers.update">
              <DriverFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/drivers/:id"
          element={
            <ProtectedRoute requiredPermission="transport-drivers.show">
              <DriverDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/drivers"
          element={
            <ProtectedRoute requiredPermission="transport-drivers.index">
              <DriversListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/vehicles/create"
          element={
            <ProtectedRoute requiredPermission="transport-vehicles.store">
              <VehicleFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/vehicles/:id/edit"
          element={
            <ProtectedRoute requiredPermission="transport-vehicles.update">
              <VehicleFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/vehicles/:id"
          element={
            <ProtectedRoute requiredPermission="transport-vehicles.show">
              <VehicleDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/vehicles"
          element={
            <ProtectedRoute requiredPermission="transport-vehicles.index">
              <VehiclesListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/work-queue/:shipmentId/create-order"
          element={
            <ProtectedRoute requiredPermission="transport-orders.store">
              <CreateTransportOrderFromShipmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/work-queue"
          element={
            <ProtectedRoute requiredPermission="transport-work-queue.index">
              <TransportWorkQueuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/requests/*"
          element={<Navigate to="/transport/work-queue" replace />}
        />
        <Route
          path="transport/requests"
          element={<Navigate to="/transport/work-queue" replace />}
        />
        <Route
          path="transport/orders/create"
          element={<Navigate to="/transport/work-queue" replace />}
        />
        <Route path="transport/orders/:id/edit" element={<RedirectToTransportOrder />} />
        <Route
          path="transport/orders/:id"
          element={
            <ProtectedRoute requiredPermission="transport-orders.show">
              <TransportOrderDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/orders"
          element={
            <ProtectedRoute requiredPermission="transport-orders.index">
              <TransportOrdersListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/orders/:orderId/workspace"
          element={
            <ProtectedRoute requiredPermission="transport-orders.show">
              <TransportContainerWorkspacePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/orders/:orderId/trips/create"
          element={
            <ProtectedRoute requiredPermission="transport-trips.store">
              <TransportTripCreatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/trips/create"
          element={
            <ProtectedRoute requiredPermission="transport-trips.store">
              <TransportTripCreatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/trips/:id"
          element={
            <ProtectedRoute requiredPermission="transport-trips.show">
              <TransportTripDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport/trips"
          element={
            <ProtectedRoute requiredPermission="transport-trips.index">
              <TransportTripsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="transport"
          element={
            <ProtectedRoute
              requiredAnyPermission={[
                'transport-work-queue.index',
                'transport-carriers.index',
                'transport-drivers.index',
                'transport-vehicles.index',
                'transport-orders.index',
                'transport-trips.index',
              ]}
            >
              <TransportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yards/dashboard"
          element={
            <ProtectedRoute requiredAnyPermission={['yards.index', 'yard-entries.index']}>
              <YardDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yards/inbound"
          element={
            <ProtectedRoute requiredPermission="yard-entries.store">
              <YardInboundPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yards/outbound"
          element={
            <ProtectedRoute requiredPermission="yard-exits.store">
              <YardOutboundPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yards/new"
          element={
            <ProtectedRoute requiredPermission="yards.store">
              <YardFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yards/:id/edit"
          element={
            <ProtectedRoute requiredPermission="yards.update">
              <YardFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yards/:id"
          element={
            <ProtectedRoute requiredPermission="yards.show">
              <YardDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yards"
          element={
            <ProtectedRoute requiredPermission="yards.index">
              <YardsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yard-entries/new"
          element={
            <ProtectedRoute requiredPermission="yard-entries.store">
              <YardEntryFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yard-entries/:id/edit"
          element={
            <ProtectedRoute requiredPermission="yard-entries.update">
              <YardEntryFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yard-entries/:id"
          element={
            <ProtectedRoute requiredPermission="yard-entries.show">
              <YardEntryDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yard-entries"
          element={
            <ProtectedRoute requiredPermission="yard-entries.index">
              <YardEntriesListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute
              requiredAnyPermission={['users.index', 'roles.index', 'permissions.index']}
            >
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="tasks"
          element={
            <ProtectedRoute
              requiredAnyPermission={['todos.my', 'todos.index', 'todos.store']}
            >
              <TasksPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="yard-service-rates"
          element={
            <ProtectedRoute requiredPermission="yard-service-rates.index">
              <YardServiceRatesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings/yard-service-rates"
          element={<Navigate to="/yard-service-rates" replace />}
        />
        <Route
          path="notifications"
          element={
            <ProtectedRoute
              requiredAnyPermission={['notifications.index', 'notifications.read']}
            >
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings/company"
          element={
            <ProtectedRoute requiredPermission="company-settings.show">
              <CompanySettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute requiredPermission="company-settings.show">
              <Navigate to="/settings/company" replace />
            </ProtectedRoute>
          }
        />
        <Route path="reports" element={<Navigate to="/clearance/reports" replace />} />
      </Route>
    </Routes>
  )
}
