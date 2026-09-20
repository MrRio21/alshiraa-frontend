export const SHIPMENT_STAGES = [
  'operation',
  'entry',
  'follow_up',
  'transport',
  'yard',
  'closure',
  'closed',
  'settled',
  'cancelled',
] as const

export type ShipmentStage = (typeof SHIPMENT_STAGES)[number]

export const ACTIVE_SHIPMENT_STAGES = [
  'operation',
  'entry',
  'follow_up',
  'transport',
  'yard',
  'closure',
] as const

export type ActiveShipmentStage = (typeof ACTIVE_SHIPMENT_STAGES)[number]

export const MANAGEMENT_EXCEPTION_CODES = [
  'OPERATION_UNASSIGNED',
  'ENTRY_UNASSIGNED',
  'FOLLOW_UP_UNASSIGNED',
  'ENTRY_INELIGIBLE_ASSIGNEE',
  'ENTRY_AGING_ATTENTION',
  'FOLLOW_UP_RECIPIENT_PHONE_MISSING',
  'FOLLOW_UP_DELIVERY_LOCATION_MISSING',
  'REQUIRED_CHARGE_INCOMPLETE',
  'COMPANY_PAYMENT_PENDING',
  'DELIVERY_ORDER_INCOMPLETE',
  'TRANSPORT_QUEUE_AGING_ATTENTION',
  'TRANSPORT_DELIVERED_AWAITING_POD',
  'TRANSPORT_ORDER_DRAFT_LEFTOVER',
  'ASSIGNEE_INACTIVE',
  'ASSIGNEE_DEPARTMENT_MISMATCH',
  'REPRESENTATIVE_UNASSIGNED',
  'REPRESENTATIVE_COVERAGE_MISMATCH',
] as const

export type ManagementExceptionCode = (typeof MANAGEMENT_EXCEPTION_CODES)[number]

export const MANAGEMENT_EXCEPTION_SEVERITIES = ['critical', 'high', 'medium', 'low'] as const

export type ManagementExceptionSeverity = (typeof MANAGEMENT_EXCEPTION_SEVERITIES)[number]

export const MANAGEMENT_EXCEPTION_CATEGORIES = [
  'assignment',
  'entry',
  'follow_up',
  'charges',
  'delivery_order',
  'transport',
  'integrity',
] as const

export type ManagementExceptionCategory = (typeof MANAGEMENT_EXCEPTION_CATEGORIES)[number]

export const MANAGEMENT_DEPARTMENT_CODES = [
  'operation',
  'entry',
  'customer_service',
  'representative',
  'accounts',
  'transport',
] as const

export type ManagementDepartmentCode = (typeof MANAGEMENT_DEPARTMENT_CODES)[number]

export const WORKLOAD_EMPLOYEE_DEPARTMENT_CODES = [
  'operation',
  'entry',
  'customer_service',
  'representative',
  'transport',
] as const

export type WorkloadEmployeeDepartmentCode = (typeof WORKLOAD_EMPLOYEE_DEPARTMENT_CODES)[number]

export const SEARCH_ENTITY_TYPES = [
  'shipment',
  'client',
  'transport_order',
  'trip',
  'driver',
  'vehicle',
  'invoice',
] as const

export type SearchEntityType = (typeof SEARCH_ENTITY_TYPES)[number]

export interface StageAgingEntry {
  stage: ShipmentStage
  count: number
  average_age_minutes: number
  oldest_age_minutes: number
  oldest_shipment_id: number | null
  oldest_shipment_reference: string | null
}

export interface DepartmentSummary {
  department: string
  department_id: number | null
  name_ar: string | null
  name_en: string | null
  active_employees: number
  active_shipments: number
  unassigned_shipments: number
  oldest_age_minutes: number
}

export interface CommandCenterShipments {
  total_active: number
  by_stage: Record<ShipmentStage, number>
  created_today: number
  completed_today: number
  transferred_to_transport_today: number
  currently_unassigned: number
}

export interface CommandCenterResponse {
  generated_at: string
  shipments: CommandCenterShipments
  stage_aging: StageAgingEntry[]
  departments: DepartmentSummary[]
}

export interface ExceptionAssignee {
  id: number
  name: string
}

export interface ExceptionClient {
  id: number
  code: string
  name: string
}

export type ExceptionMetadata = Record<string, unknown>

export interface ManagementException {
  code: ManagementExceptionCode | string
  severity: ManagementExceptionSeverity | string
  category: ManagementExceptionCategory | string
  shipment_id: number
  shipment_reference: string | null
  bl_number: string | null
  current_stage: ShipmentStage | string | null
  assignee: ExceptionAssignee | null
  client: ExceptionClient | null
  detected_at: string | null
  age_minutes: number
  reason: string
  metadata: ExceptionMetadata
}

export interface ManagementPagination {
  total: number
  per_page: number
  current_page: number
  last_page: number
  from: number | null
  to: number | null
}

export interface ExceptionsResponse {
  items: ManagementException[]
  pagination: ManagementPagination
}

export interface ExceptionListParams {
  category?: ManagementExceptionCategory | string
  severity?: ManagementExceptionSeverity | string
  stage?: ShipmentStage | string
  assignee_id?: number
  department_id?: number
  client_id?: number
  min_age_minutes?: number
  max_age_minutes?: number
  search?: string
  per_page?: number
  page?: number
}

export interface WorkloadEmployeeDepartment {
  id: number | null
  code: string | null
  name_ar: string | null
  name_en: string | null
}

export interface WorkloadEmployee {
  user_id: number
  name: string
  is_active: boolean
  department: WorkloadEmployeeDepartment
  active_assigned_shipments: number
  by_stage: Record<ShipmentStage, number>
  oldest_age_minutes: number
  oldest_shipment_id: number | null
  completed_today: number
  aging_attention_count: number
}

export interface WorkloadsResponse {
  generated_at: string
  aging_attention_minutes: number
  departments: DepartmentSummary[]
  employees: WorkloadEmployee[]
}

export interface SearchHit {
  entity_type: SearchEntityType | string
  id: number
  primary_label: string | null
  secondary_label: string | null
  context: Record<string, unknown>
}

export interface SearchResponse {
  shipments: SearchHit[]
  clients: SearchHit[]
  transport_orders: SearchHit[]
  trips: SearchHit[]
  drivers: SearchHit[]
  vehicles: SearchHit[]
  invoices: SearchHit[]
}
