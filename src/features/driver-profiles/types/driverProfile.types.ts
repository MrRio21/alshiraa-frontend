import type { DriverCompensationType, DriverPortPermit, EmployeeStatus } from '@/features/hr/types/hr.types'
import type { BaseEntity, PaginationParams } from '@/types/api.type'

/** A company driver as the administration sees it (no salary / iqama data). */
export interface DriverProfile extends BaseEntity {
  employee_number: string
  name_ar: string
  name: string
  phone: string
  status: EmployeeStatus
  driver: {
    id: number
    driver_code: string
    compensation_type: DriverCompensationType | null
    license_number: string | null
    license_type: string | null
    license_expiry_date: string | null
    driver_card_number: string | null
    driver_card_issue_date: string | null
    driver_card_expiry_date: string | null
    is_active: boolean
    port_permits: DriverPortPermit[]
  } | null
}

export interface DriverProfileInput {
  driver_code?: string | null
  license_number?: string | null
  license_type?: string | null
  license_expiry_date?: string | null
  driver_card_number?: string | null
  driver_card_issue_date?: string | null
  driver_card_expiry_date?: string | null
  port_permits?: Array<Omit<DriverPortPermit, 'id' | 'port'>>
}

export interface DriverProfileListParams extends PaginationParams {
  status?: EmployeeStatus
  expiring_within_days?: number
}
