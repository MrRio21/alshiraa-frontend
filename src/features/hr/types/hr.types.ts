import type { BaseEntity, PaginationParams } from '@/types/api.type'

export type EmployeeStatus = 'active' | 'terminated'

/** How a company driver is paid: salary, salary + رد سائق, or رد سائق only. */
export type DriverCompensationType = 'salary' | 'salary_and_trip_allowance' | 'trip_allowance'

export interface JobTitle extends BaseEntity {
  code: string
  name_ar: string
  name_en: string | null
  name: string
  is_active: boolean
  employees_count?: number
}

export interface JobTitleListParams extends PaginationParams {
  is_active?: 0 | 1
}

export interface JobTitleInput {
  code?: string
  name_ar?: string
  name_en?: string | null
  is_active?: boolean
}

export type ContractState = 'active' | 'upcoming' | 'ended'

/** An employment contract; the one in force during a month gives that month's salary. */
export interface EmployeeContract {
  id: number
  employee_id: number
  contract_number: string | null
  start_date: string
  /** null = open-ended */
  end_date: string | null
  basic_salary: string
  notes: string | null
  has_file: boolean
  file_name: string | null
  state: ContractState
  days_left: number | null
  employee?: { id: number; employee_number: string | null; name: string; job_title: string | null; is_driver: boolean | null }
}

export interface EmployeeContractInput {
  contract_number: string | null
  start_date: string
  end_date: string | null
  basic_salary: string
  notes: string | null
  file?: File | null
}

export type TerminationReason = 'resignation' | 'dismissal' | 'contract_end'

export interface TerminateEmployeeInput {
  termination_date: string
  termination_reason: TerminationReason
  termination_notes: string | null
}

/** A file kept on the employee's record, under the name the uploader gave it. */
export interface EmployeeDocument {
  id: number
  name: string
  original_name: string
  mime_type: string
  size: number
  uploaded_by?: string | null
  created_at: string
}

export interface Employee extends BaseEntity {
  employee_number: string
  name_ar: string
  name_en: string | null
  name: string
  phone: string
  nationality: string | null
  job_title_id: number
  job_title?: { id: number; code: string; name: string } | null
  hire_date: string
  iqama_number: string
  iqama_expiry_date: string
  /** Salary of the contract in force today (null without one). */
  basic_salary: string | null
  current_contract?: { id: number; start_date: string; end_date: string | null } | null
  currency_code: string
  status: EmployeeStatus
  termination_date?: string | null
  termination_reason?: TerminationReason | null
  termination_notes?: string | null
  user_id: number | null
  /** Linked login account. */
  user?: EmployeeUser | null
  is_driver?: boolean
  driver_id?: number | null
  notes: string | null
}

export interface EmployeeUser {
  id: number
  name: string
  email: string
  is_active: boolean
}

/** New login account created for an employee. */
export interface EmployeeAccountCandidate {
  id: number
  name: string
  employee_number: string
  phone: string
}

export interface EmployeeAccountInput {
  email: string
  password: string
  password_confirmation: string
  department_id?: number | null
  roles?: string[]
}

export interface EmployeeInput {
  /** Link an existing account (null unlinks). Exclusive with `account`. */
  user_id?: number | null
  account?: EmployeeAccountInput
  employee_number?: string | null
  name_ar?: string
  name_en?: string | null
  phone?: string
  nationality?: string | null
  job_title_id?: number | null
  hire_date?: string
  iqama_number?: string
  iqama_expiry_date?: string
  status?: EmployeeStatus
  notes?: string | null
}

export interface EmployeeListParams extends PaginationParams {
  job_title_id?: number
  status?: EmployeeStatus
  is_driver?: 0 | 1
  iqama_expiring_within_days?: number
}

export interface DriverPortPermit {
  id?: number
  port_id: number
  port?: { id: number; code: string; name: string } | null
  permit_number: string
  issue_date: string
  expiry_date: string
}

export interface HrDriverDetails {
  id: number
  driver_code: string
  compensation_type: DriverCompensationType | null
  alternative_phone: string | null
  email: string | null
  license_number: string | null
  license_type: string | null
  license_expiry_date: string | null
  driver_card_number: string | null
  driver_card_issue_date: string | null
  driver_card_expiry_date: string | null
  is_active: boolean
  port_permits: DriverPortPermit[]
}

/** Employee record + its company-driver data (route id = employee id). */
export interface HrDriver extends Employee {
  driver: HrDriverDetails | null
}

export interface HrDriverInput extends EmployeeInput {
  driver_code?: string | null
  compensation_type?: DriverCompensationType
  alternative_phone?: string | null
  email?: string | null
  license_number?: string | null
  license_type?: string | null
  license_expiry_date?: string | null
  driver_card_number?: string | null
  driver_card_issue_date?: string | null
  driver_card_expiry_date?: string | null
  port_permits?: Array<Omit<DriverPortPermit, 'id' | 'port'>>
}

export interface HrDriverListParams extends PaginationParams {
  status?: EmployeeStatus
  expiring_within_days?: number
}
