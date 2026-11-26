
export const API_CONFIG = {
  // Prefer VITE_API_URL. Fall back to the Vite `/api` proxy → logistics.test
  // so a missing local .env does not send requests to the SPA origin (404).
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 15_000,
  storageKeys: {
    token: 'auth_token',
    authStore: 'gsl-auth-storage',
  },
} as const

export const API_ROUTES = {
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    logoutAll: '/auth/logout-all',
    me: '/auth/me',
    register: '/auth/register',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
    profile: '/auth/profile',
    changePassword: '/auth/change-password',
  },
  users: {
    list: '/users',
    options: '/users/options',
    detail: (id: number) => `/users/${id}`,
    status: (id: number) => `/users/${id}/status`,
    roles: (id: number) => `/users/${id}/roles`,
    permissions: (id: number) => `/users/${id}/permissions`,
  },
  roles: {
    list: '/roles',
    detail: (id: number) => `/roles/${id}`,
  },
  permissions: {
    list: '/permissions',
    all: '/permissions/all',
    detail: (id: number) => `/permissions/${id}`,
  },
  clients: '/clients',
  clientBulkAssignFollowUp: '/clients/bulk-assign-follow-up',
  clientNextCode: '/clients/next-code',
  clientAttachments: (clientId: number) => `/clients/${clientId}/attachments`,
  clientAttachment: (clientId: number, attachmentId: number) =>
    `/clients/${clientId}/attachments/${attachmentId}`,
  clientAttachmentFile: (clientId: number, attachmentId: number) =>
    `/clients/${clientId}/attachments/${attachmentId}/file`,
  shipmentClientAttachments: (shipmentId: number) =>
    `/shipments/${shipmentId}/client-attachments`,
  shipmentClientAttachment: (shipmentId: number, attachmentId: number) =>
    `/shipments/${shipmentId}/client-attachments/${attachmentId}`,
  shipmentClientAttachmentFile: (shipmentId: number, attachmentId: number) =>
    `/shipments/${shipmentId}/client-attachments/${attachmentId}/file`,
  subClients: '/sub-clients',
  countries: '/countries',
  cities: '/cities',
  representativeCoverageAreas: '/representative-coverage-areas',
  suppliers: '/suppliers',
  freightForwarders: '/freight-forwarders',
  ports: '/ports',
  terminals: '/terminals',
  shippingLines: '/shipping-lines',
  shipmentStatuses: '/shipment-statuses',
  clearanceStatuses: '/clearance-statuses',
  vesselStatuses: '/vessel-statuses',
  agents: '/agents',
  brokers: '/brokers',
  contracts: {
    list: '/contracts',
    detail: (id: number) => `/contracts/${id}`,
    clearanceRates: (id: number) => `/contracts/${id}/clearance-rates`,
    transportRates: (id: number) => `/contracts/${id}/transport-rates`,
    documents: (id: number) => `/contracts/${id}/documents`,
  },
  shipments: {
    list: '/shipments',
    my: '/shipments/my',
    detail: (id: number) => `/shipments/${id}`,
    containers: (id: number) => `/shipments/${id}/containers`,
    container: (shipmentId: number, containerId: number) =>
      `/shipments/${shipmentId}/containers/${containerId}`,
    applyContractPrice: (id: number) => `/shipments/${id}/apply-contract-price`,
    contractPrice: (id: number) => `/shipments/${id}/contract-price`,
    statusLogs: (id: number) => `/shipments/${id}/status-logs`,
    shipmentAttachments: (id: number) => `/shipments/${id}/shipment-attachments`,
    shipmentAttachment: (shipmentId: number, attachmentId: number) =>
      `/shipments/${shipmentId}/shipment-attachments/${attachmentId}`,
  },
  attachmentNames: '/attachment-names',
  attachments: '/attachments',
  settings: {
    company: '/settings/company',
  },
} as const
