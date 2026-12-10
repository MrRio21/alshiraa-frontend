export const MANAGEMENT_DASHBOARD_VIEW = 'management-dashboard.view'
export const MANAGEMENT_EXCEPTIONS_VIEW = 'management-exceptions.view'
export const MANAGEMENT_WORKLOADS_VIEW = 'management-workloads.view'
export const MANAGEMENT_SEARCH_USE = 'management-search.use'
export const MANAGEMENT_AUDIT_VIEW = 'management-audit.view'
export const MANAGEMENT_ACCESS_CONTROL_VIEW = 'management-access-control.view'
export const MANAGEMENT_ACCESS_CONTROL_USER_VIEW = 'management-access-control-user.view'
export const SETTINGS_SHOW = 'settings.show'
export const SETTINGS_UPDATE = 'settings.update'

export const MANAGEMENT_ANY_PERMISSION = [
  MANAGEMENT_DASHBOARD_VIEW,
  MANAGEMENT_EXCEPTIONS_VIEW,
  MANAGEMENT_WORKLOADS_VIEW,
  MANAGEMENT_SEARCH_USE,
  MANAGEMENT_AUDIT_VIEW,
  MANAGEMENT_ACCESS_CONTROL_VIEW,
  MANAGEMENT_ACCESS_CONTROL_USER_VIEW,
] as const
