export const AUDIT_ACTIONS = [
  'USER_CREATED',
  'USER_UPDATED',
  'USER_DEPARTMENT_CHANGED',
  'USER_YARDS_CHANGED',
  'USER_ACTIVATED',
  'USER_DEACTIVATED',
  'USER_DELETED',
  'ADMIN_PASSWORD_CHANGED',
  'USER_PASSWORD_CHANGED',
  'USER_PASSWORD_RESET',
  'USER_ROLE_SYNCED',
  'ROLE_PRIVILEGED_ASSIGNED',
  'ROLE_PRIVILEGED_REMOVED',
  'PRIVILEGED_ACCESS_DENIED',
  'USER_PERMISSIONS_SYNCED',
  'ROLE_CREATED',
  'ROLE_UPDATED',
  'ROLE_DELETED',
  'ROLE_PERMISSIONS_UPDATED',
  'PERMISSION_CREATED',
  'PERMISSION_DELETED',
  'SHIPMENT_DELETED',
  'SHIPMENT_TRANSACTION_NUMBER_CORRECTED',
  'SHIPMENT_OPERATION_LOCK_OVERRIDDEN',
  'SHIPMENT_STAGE_REQUIREMENTS_OVERRIDDEN',
  'FINANCE_SETTINGS_UPDATED',
  'FISCAL_YEAR_CLOSED',
  'INVOICE_COLLECTED',
  'PAYMENT_CONFIRMED',
  'TRANSPORT_ORDER_CANCELLED',
  'TRANSPORT_TRIP_CANCELLED',
  'TRANSPORT_ORDER_DELETED',
  'TRANSPORT_TRIP_DELETED',
  'CONTAINER_EMPTY_RETURN_UNDONE',
  'TRANSPORT_EMPTY_RETURN_OVERRIDDEN',
  'TRANSPORT_EMPTY_RETURN_OVERRIDE_REVOKED',
  'TRANSPORT_EXPENSE_APPROVED',
  'TRANSPORT_EXPENSE_DELETED',
  'YARD_DELETED',
  'YARD_ZONE_CREATED',
  'YARD_ZONE_UPDATED',
  'YARD_ZONE_DELETED',
  'YARD_ENTRY_CREATED',
  'YARD_ENTRY_UPDATED',
  'YARD_ENTRY_MOVED',
  'YARD_ENTRY_DELETED',
  'YARD_EXIT_DELETED',
  'YARD_RATE_CREATED',
  'YARD_RATE_UPDATED',
  'YARD_RATE_DELETED',
  'YARD_SERVICE_CREATED',
  'YARD_SERVICE_UPDATED',
  'YARD_SERVICE_DELETED',
  'YARD_CONTAINER_TYPE_CREATED',
  'YARD_CONTAINER_TYPE_UPDATED',
  'YARD_CONTAINER_TYPE_DELETED',
  'YARD_EXIT_CREATED',
  'YARD_EXIT_UPDATED',
  'YARD_EXIT_RELEASED',
  'YARD_ENTRY_SERVICE_ADDED',
  'YARD_ENTRY_SERVICE_UPDATED',
  'YARD_ENTRY_SERVICE_REMOVED',
  'CLIENT_CREATED',
  'CLIENT_UPDATED',
  'CLIENT_DELETED',
  'CLIENT_FOLLOW_UP_OFFICER_CHANGED',
  'CLIENT_PORTAL_USER_CHANGED',
  'MASTER_DATA_CREATED',
  'MASTER_DATA_UPDATED',
  'MASTER_DATA_DELETED',
  'CONTRACT_CREATED',
  'CONTRACT_UPDATED',
  'CONTRACT_DELETED',
  'CONTRACT_RATE_CREATED',
  'CONTRACT_RATE_UPDATED',
  'CONTRACT_RATE_DELETED',
  'CONTRACT_DOCUMENT_CREATED',
  'CONTRACT_DOCUMENT_UPDATED',
  'CONTRACT_DOCUMENT_DELETED',
  'SETTINGS_UPDATED',
  'SHIPMENT_SERVICE_ADDED',
  'SHIPMENT_SERVICE_UPDATED',
  'SHIPMENT_SERVICE_DELETED',
  'SHIPMENT_SERVICE_PRICE_RAISED',
  'ACCOUNT_CREATED',
  'ACCOUNT_UPDATED',
  'ACCOUNT_DELETED',
  'JOURNAL_ENTRY_POSTED',
  'JOURNAL_ENTRY_UPDATED',
  'JOURNAL_ENTRY_CANCELLED',
  'SHIPMENT_SERVICE_CANCELLED',
  'SERVICE_EXPENSE_ADDED',
  'SERVICE_EXPENSE_UPDATED',
  'SERVICE_EXPENSE_CANCELLED',
  'CLIENT_DEPOSIT_ADDED',
  'CLIENT_DEPOSIT_UPDATED',
  'CLIENT_DEPOSIT_CANCELLED',
  'PURCHASE_INVOICE_ADDED',
  'PURCHASE_INVOICE_UPDATED',
  'PURCHASE_INVOICE_NOTE_ADDED',
  'PURCHASE_INVOICE_CANCELLED',
  'CLIENT_INVOICE_ISSUED',
  'CLIENT_INVOICE_CANCELLED',
  'CLIENT_INVOICE_NOTE_ADDED',
  'CLIENT_INVOICE_UPDATED',
  'VAT_PERIOD_SETTLED',
  'VAT_SETTLEMENT_CANCELLED',
  'FIXED_ASSET_ADDED',
  'FIXED_ASSET_UPDATED',
  'FIXED_ASSET_CANCELLED',
  'DEPRECIATION_POSTED',
  'DEPRECIATION_CANCELLED',
  'ZAKAT_TAX_POSTED',
  'ZAKAT_TAX_CANCELLED',
  'YEAR_CLOSED',
  'OPENING_BALANCES_SAVED',
  'OPENING_BALANCE_ADDED',
  'OPENING_BALANCE_CANCELLED',
  'CASH_TRANSFER_ADDED',
  'CASH_TRANSFER_CANCELLED',
  'GENERAL_RECEIPT_ADDED',
  'GENERAL_RECEIPT_CANCELLED',
  'FIXED_ASSET_DISPOSED',
  'FIXED_ASSET_DISPOSAL_CANCELLED',
  'MANUAL_ENTRY_ADDED',
  'MANUAL_ENTRY_CANCELLED',
  'PROFIT_DISTRIBUTED',
  'PROFIT_DISTRIBUTION_CANCELLED',
  'YEAR_REOPENED',
  'CLIENT_RECEIPT_ADDED',
  'CLIENT_RECEIPT_UPDATED',
  'CLIENT_RECEIPT_CANCELLED',
  'PAYMENT_VOUCHER_ADDED',
  'PAYMENT_VOUCHER_UPDATED',
  'PAYMENT_VOUCHER_CANCELLED',
  'EMPLOYEE_TERMINATED',
  'EMPLOYEE_REINSTATED',
  'EMPLOYEE_DOCUMENT_UPLOADED',
  'EMPLOYEE_DOCUMENT_DELETED',
  'EMPLOYEE_CONTRACT_ADDED',
  'EMPLOYEE_CONTRACT_UPDATED',
  'EMPLOYEE_CONTRACT_DELETED',
  'DRIVER_PROFILE_UPDATED',
] as const

export type AuditAction = (typeof AUDIT_ACTIONS)[number]

export const AUDIT_CATEGORIES = [
  'security',
  'users',
  'roles_permissions',
  'shipments',
  'finance',
  'transport',
  'yard',
  'clients',
  'master_data',
  'contracts',
  'settings',
] as const

export type AuditCategory = (typeof AUDIT_CATEGORIES)[number]

export const AUDIT_SEVERITIES = ['critical', 'high', 'warning', 'info'] as const

export type AuditSeverity = (typeof AUDIT_SEVERITIES)[number]

export const AUDIT_MODULES = [
  'auth',
  'permission',
  'logistics',
  'finance',
  'transport',
  'yard',
  'masterdata',
  'contracts',
  'management',
] as const

export type AuditModule = (typeof AUDIT_MODULES)[number]

export const AUDIT_ENTITY_TYPES = [
  'user',
  'role',
  'permission',
  'shipment',
  'client',
  'department',
  'contract',
  'contract_transport_rate',
  'contract_document',
  'transport_order',
  'transport_trip',
  'transport_expense',
  'yard',
  'yard_entry',
  'yard_exit',
  'yard_service_rate',
  'yard_service',
  'yard_container_type',
  'agent',
  'broker',
  'supplier',
  'freight_forwarder',
  'shipping_line',
  'port',
  'terminal',
  'clearance_status',
  'vessel_status',
  'shipment_status',
] as const

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number]

export const PRIVILEGED_ROLE_ACTIONS = [
  'ROLE_PRIVILEGED_ASSIGNED',
  'ROLE_PRIVILEGED_REMOVED',
] as const

export const PASSWORD_AUDIT_ACTIONS = [
  'ADMIN_PASSWORD_CHANGED',
  'USER_PASSWORD_CHANGED',
  'USER_PASSWORD_RESET',
] as const

export const SENSITIVE_AUDIT_SEVERITIES = ['critical', 'high'] as const

export interface AuditActor {
  id: number
  name: string | null
}

export interface AuditTarget {
  type: string | null
  id: number | null
  label: string | null
}

export type AuditValueMap = Record<string, unknown>

export interface AuditLog {
  id: number
  action: AuditAction | string
  category: AuditCategory | string
  severity: AuditSeverity | string
  module: AuditModule | string
  actor: AuditActor | null
  target: AuditTarget
  old_values: AuditValueMap
  new_values: AuditValueMap
  metadata: AuditValueMap
  reason: string | null
  shipment_id: number | null
  ip_address: string | null
  created_at: string | null
}

export interface AuditListParams {
  actor_id?: number
  action?: string
  category?: string
  severity?: string
  module?: string
  auditable_type?: string
  entity_type?: string
  auditable_id?: number
  shipment_id?: number
  user_id?: number
  date_from?: string
  date_to?: string
  search?: string
  per_page?: number
  page?: number
}

export interface AuditLogsResponse {
  items: AuditLog[]
  pagination: {
    total: number
    per_page: number
    current_page: number
    last_page: number
    from: number | null
    to: number | null
  }
}
