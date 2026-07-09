export const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_URL || 'http://logistics.test/api/v1',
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
  suppliers: '/suppliers',
  freightForwarders: '/freight-forwarders',
  ports: '/ports',
  terminals: '/terminals',
  shippingLines: '/shipping-lines',
  shipmentStatuses: '/shipment-statuses',
  clearanceStatuses: '/clearance-statuses',
  vesselStatuses: '/vessel-statuses',
  agents: '/agents',
  shipments: {
    list: '/shipments',
    detail: (id: number) => `/shipments/${id}`,
    containers: (id: number) => `/shipments/${id}/containers`,
    container: (shipmentId: number, containerId: number) =>
      `/shipments/${shipmentId}/containers/${containerId}`,
    statusLogs: (id: number) => `/shipments/${id}/status-logs`,
    shipmentAttachments: (id: number) => `/shipments/${id}/shipment-attachments`,
    shipmentAttachment: (shipmentId: number, attachmentId: number) =>
      `/shipments/${shipmentId}/shipment-attachments/${attachmentId}`,
  },
  attachmentNames: '/attachment-names',
  attachments: '/attachments',
} as const
