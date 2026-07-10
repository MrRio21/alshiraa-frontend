import { Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from './routeGuards'
import { LoginPage } from '@/features/auth/components/LoginPage'
import { AppShell } from '@/components/layout/AppShell'
import DashboardPage from '@/features/dashboard/pages/DashboardPage'
import { ShipmentsPage } from '@/features/shipments/components/ShipmentsPage'
import { ShipmentDetailPage } from '@/features/shipments/components/ShipmentDetailPage'
import { ShipmentFormPage } from '@/features/shipments/components/ShipmentFormPage'
import { ClientsListPage } from '@/features/clients/components/ClientsListPage'
import { ClientFormPage } from '@/features/clients/components/ClientFormPage'
import { ClientDetailPage } from '@/features/clients/components/ClientDetailPage'
import { ClientBranchesListPage } from '@/features/client-branches/components/ClientBranchesListPage'
import { ClientBranchFormPage } from '@/features/client-branches/components/ClientBranchFormPage'
import { ClientBranchDetailPage } from '@/features/client-branches/components/ClientBranchDetailPage'
import { AgentsListPage } from '@/features/agents/components/AgentsListPage'
import { AgentFormPage } from '@/features/agents/components/AgentFormPage'
import { AgentDetailPage } from '@/features/agents/components/AgentDetailPage'
import { DriversPage } from '@/features/drivers/components/DriversPage'
import { FinancePage } from '@/features/finance/components/FinancePage'
import { SuppliersPage } from '@/features/master-data/components/SuppliersPage'
import { PortsListPage } from '@/features/ports/components/PortsListPage'
import { PortFormPage } from '@/features/ports/components/PortFormPage'
import { TerminalsListPage } from '@/features/terminals/components/TerminalsListPage'
import { TerminalFormPage } from '@/features/terminals/components/TerminalFormPage'
import { FreightForwardersPage } from '@/features/master-data/components/FreightForwardersPage'
import { ShippingLinesPage } from '@/features/master-data/components/ShippingLinesPage'
import { ShipmentStatusesPage } from '@/features/master-data/components/ShipmentStatusesPage'
import { UsersPage } from '@/features/users/components/UsersPage'
import { RolesPage } from '@/features/roles/components/RolesPage'
import { UnauthorizedPage } from '@/components/UnauthorizedPage'
import CustomsPage from '@/features/customs/components/CustomsPage'
import { AttachmentNamesListPage } from '@/features/attachment-names/components/AttachmentNamesListPage'
import { AttachmentNameFormPage } from '@/features/attachment-names/components/AttachmentNameFormPage'
import DailyUpdatesPage from '@/features/daily-updates/components/DailyUpdatesPage'
import TransportPage from '@/features/transport/components/TransportPage'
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
import ContainerExtensionPage from '@/features/container-extension/components/ContainerExtensionPage'
import AdminPage from '@/features/admin/components/AdminPage'
import TasksPage from '@/features/tasks/components/TasksPage'

function SettingsPlaceholder() {
  return (
    <div className="space-y-5 animate-slide-up">
      <div>
        <h1 className="text-xl font-bold text-slate-800">الإعدادات</h1>
        <p className="text-slate-500 text-sm mt-0.5">إعدادات نظام GSL ERP</p>
      </div>
      <div className="card p-8">
        <p className="text-slate-500">قيد التطوير — سيتم ربط البيانات قريباً.</p>
      </div>
    </div>
  )
}

function ReportsPlaceholder() {
  return (
    <div className="space-y-5 animate-slide-up">
      <div>
        <h1 className="text-xl font-bold text-slate-800">التقارير</h1>
        <p className="text-slate-500 text-sm mt-0.5">تقارير الشحنات والمالية</p>
      </div>
      <div className="card p-8">
        <p className="text-slate-500">قيد التطوير — سيتم ربط البيانات قريباً.</p>
      </div>
    </div>
  )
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
        <Route path="shipments/create" element={<ShipmentFormPage />} />
        <Route path="shipments/:id/edit" element={<ShipmentFormPage />} />
        <Route path="shipments/:id" element={<ShipmentDetailPage />} />
        <Route path="shipments" element={<ShipmentsPage />} />
        <Route path="clients/create" element={<ClientFormPage />} />
        <Route path="clients/:id/edit" element={<ClientFormPage />} />
        <Route path="clients/:id" element={<ClientDetailPage />} />
        <Route path="clients" element={<ClientsListPage />} />
        <Route path="client-branches/create" element={<ClientBranchFormPage />} />
        <Route path="client-branches/:id/edit" element={<ClientBranchFormPage />} />
        <Route path="client-branches/:id" element={<ClientBranchDetailPage />} />
        <Route path="client-branches" element={<ClientBranchesListPage />} />
        <Route path="agents/create" element={<AgentFormPage />} />
        <Route path="agents/:id/edit" element={<AgentFormPage />} />
        <Route path="agents/:id" element={<AgentDetailPage />} />
        <Route path="agents" element={<AgentsListPage />} />
        <Route path="drivers" element={<DriversPage />} />
        <Route path="finance" element={<FinancePage />} />
        <Route path="suppliers" element={<SuppliersPage />} />
        <Route path="ports/create" element={<PortFormPage />} />
        <Route path="ports/:id/edit" element={<PortFormPage />} />
        <Route path="ports" element={<PortsListPage />} />
        <Route path="terminals/create" element={<TerminalFormPage />} />
        <Route path="terminals/:id/edit" element={<TerminalFormPage />} />
        <Route path="terminals" element={<TerminalsListPage />} />
        <Route path="attachment-names/create" element={<AttachmentNameFormPage />} />
        <Route path="attachment-names/:id/edit" element={<AttachmentNameFormPage />} />
        <Route path="attachment-names" element={<AttachmentNamesListPage />} />
        <Route path="freight-forwarders" element={<FreightForwardersPage />} />
        <Route path="shipping-lines" element={<ShippingLinesPage />} />
        <Route path="shipment-statuses" element={<ShipmentStatusesPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="roles" element={<RolesPage />} />
        <Route path="customs" element={<CustomsPage />} />
        <Route path="daily-updates" element={<DailyUpdatesPage />} />
        <Route path="transport" element={<TransportPage />} />
        <Route path="yards/dashboard" element={<YardDashboardPage />} />
        <Route path="yards/inbound" element={<YardInboundPage />} />
        <Route path="yards/outbound" element={<YardOutboundPage />} />
        <Route path="yards/new" element={<YardFormPage />} />
        <Route path="yards/:id/edit" element={<YardFormPage />} />
        <Route path="yards/:id" element={<YardDetailPage />} />
        <Route path="yards" element={<YardsListPage />} />
        <Route path="yard-entries/new" element={<YardEntryFormPage />} />
        <Route path="yard-entries/:id/edit" element={<YardEntryFormPage />} />
        <Route path="yard-entries/:id" element={<YardEntryDetailPage />} />
        <Route path="yard-entries" element={<YardEntriesListPage />} />
        <Route path="container-extension" element={<ContainerExtensionPage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="settings/yard-service-rates" element={<YardServiceRatesPage />} />
        <Route path="settings" element={<SettingsPlaceholder />} />
        <Route path="reports" element={<ReportsPlaceholder />} />
      </Route>
    </Routes>
  )
}
