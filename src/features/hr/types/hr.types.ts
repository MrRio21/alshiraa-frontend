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
  /** The yard that bears the salary; null: the company's own staff. */
  yard_id?: number | null
  yard?: { id: number; name: string } | null
  hire_date: string
  iqama_number: string
  iqama_expiry_date: string
  /** Original name of the stored copy; null when none was uploaded. */
  iqama_file_name?: string | null
  passport_number?: string | null
  passport_country_id?: number | null
  passport_country?: { id: number; name: string } | null
  passport_expiry_date?: string | null
  passport_file_name?: string | null
  medical_insurance_number?: string | null
  medical_insurance_expiry_date?: string | null
  medical_insurance_file_name?: string | null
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
  /** Set for a company driver (job title «سائق»). */
  driver?: EmployeeDriverDetails | null
  notes: string | null
}

/** Driver-only data HR edits with a «سائق» employee; licence, operating card and port permits are completed in Master Data → Drivers. */
export interface EmployeeDriverDetails {
  id: number
  driver_code: string
  compensation_type: DriverCompensationType | null
  alternative_phone: string | null
  email: string | null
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
  yard_id?: number | null
  hire_date?: string
  iqama_number?: string
  iqama_expiry_date?: string
  passport_number?: string | null
  passport_country_id?: number | null
  passport_expiry_date?: string | null
  medical_insurance_number?: string | null
  medical_insurance_expiry_date?: string | null
  /** New copies (sent as multipart); a new one replaces the stored copy. */
  iqama_file?: File | null
  passport_file?: File | null
  medical_insurance_file?: File | null
  /** More named files saved with the form (needs employees.documents). */
  documents?: { name: string; file: File }[]
  status?: EmployeeStatus
  notes?: string | null
  /** Required when the job title is «سائق» and the employee is not a driver yet. */
  compensation_type?: DriverCompensationType
}

/** The identity papers whose copy is kept on the employee row. */
export type EmployeeIdentityFileKind = 'iqama' | 'passport' | 'medical_insurance'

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
