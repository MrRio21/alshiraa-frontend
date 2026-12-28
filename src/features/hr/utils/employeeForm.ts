import type { Employee, EmployeeInput } from '../types/hr.types'
import { nullIfEmpty } from './hrEnums'

/** Form values shared by the employee and driver forms. */
export interface EmployeeFormFields {
  employee_number: string
  name_ar: string
  name_en: string
  phone: string
  nationality: string
  job_title_id: number | null
  yard_id: number | null
  hire_date: string
  iqama_number: string
  iqama_expiry_date: string
  passport_number: string
  passport_country_id: number | null
  passport_expiry_date: string
  medical_insurance_number: string
  medical_insurance_expiry_date: string
  /** Newly picked copies; the stored ones are shown from the employee record. */
  iqama_file: File | null
  passport_file: File | null
  medical_insurance_file: File | null
  /** More named files added on the form; saved with it. */
  documents: NewEmployeeDocument[]
  status: 'active' | 'terminated'
  notes: string
}

export interface NewEmployeeDocument {
  name: string
  file: File | null
}

export const EMPLOYEE_FORM_DEFAULTS: EmployeeFormFields = {
  employee_number: '',
  name_ar: '',
  name_en: '',
  phone: '',
  nationality: '',
  job_title_id: null,
  yard_id: null,
  hire_date: '',
  iqama_number: '',
  iqama_expiry_date: '',
  passport_number: '',
  passport_country_id: null,
  passport_expiry_date: '',
  medical_insurance_number: '',
  medical_insurance_expiry_date: '',
  iqama_file: null,
  passport_file: null,
  medical_insurance_file: null,
  documents: [],
  status: 'active',
  notes: '',
}

export function employeeToFormValues(employee: Employee): EmployeeFormFields {
  return {
    employee_number: employee.employee_number ?? '',
    name_ar: employee.name_ar,
    name_en: employee.name_en ?? '',
    phone: employee.phone ?? '',
    nationality: employee.nationality ?? '',
    job_title_id: employee.job_title_id,
    yard_id: employee.yard_id ?? null,
    hire_date: employee.hire_date ?? '',
    iqama_number: employee.iqama_number ?? '',
    iqama_expiry_date: employee.iqama_expiry_date ?? '',
    passport_number: employee.passport_number ?? '',
    passport_country_id: employee.passport_country_id ?? null,
    passport_expiry_date: employee.passport_expiry_date ?? '',
    medical_insurance_number: employee.medical_insurance_number ?? '',
    medical_insurance_expiry_date: employee.medical_insurance_expiry_date ?? '',
    iqama_file: null,
    passport_file: null,
    medical_insurance_file: null,
    documents: [],
    status: employee.status,
    notes: employee.notes ?? '',
  }
}

export function employeeFormToPayload(values: EmployeeFormFields, isEdit: boolean): EmployeeInput {
  return {
    ...(values.employee_number || isEdit ? { employee_number: nullIfEmpty(values.employee_number) } : {}),
    name_ar: values.name_ar,
    name_en: nullIfEmpty(values.name_en),
    phone: values.phone,
    nationality: nullIfEmpty(values.nationality),
    job_title_id: values.job_title_id,
    yard_id: values.yard_id,
    hire_date: values.hire_date,
    iqama_number: values.iqama_number,
    iqama_expiry_date: values.iqama_expiry_date,
    passport_number: nullIfEmpty(values.passport_number),
    passport_country_id: values.passport_country_id || null,
    passport_expiry_date: nullIfEmpty(values.passport_expiry_date),
    medical_insurance_number: nullIfEmpty(values.medical_insurance_number),
    medical_insurance_expiry_date: nullIfEmpty(values.medical_insurance_expiry_date),
    // Only a newly picked copy is sent: the stored one stays otherwise.
    ...(values.iqama_file ? { iqama_file: values.iqama_file } : {}),
    ...(values.passport_file ? { passport_file: values.passport_file } : {}),
    ...(values.medical_insurance_file ? { medical_insurance_file: values.medical_insurance_file } : {}),
    ...documentsPayload(values.documents),
    notes: nullIfEmpty(values.notes),
  }
}

/** The added rows (each one has a file: the form requires it). */
function documentsPayload(documents: NewEmployeeDocument[]): Pick<EmployeeInput, 'documents'> {
  const rows = documents.flatMap((row) => (row.file ? [{ name: row.name.trim(), file: row.file }] : []))
  return rows.length ? { documents: rows } : {}
}
