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
  hire_date: string
  iqama_number: string
  iqama_expiry_date: string
  basic_salary: string
  status: 'active' | 'terminated'
  notes: string
}

export const EMPLOYEE_FORM_DEFAULTS: EmployeeFormFields = {
  employee_number: '',
  name_ar: '',
  name_en: '',
  phone: '',
  nationality: '',
  job_title_id: null,
  hire_date: '',
  iqama_number: '',
  iqama_expiry_date: '',
  basic_salary: '',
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
    hire_date: employee.hire_date ?? '',
    iqama_number: employee.iqama_number ?? '',
    iqama_expiry_date: employee.iqama_expiry_date ?? '',
    basic_salary: employee.basic_salary ?? '',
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
    hire_date: values.hire_date,
    iqama_number: values.iqama_number,
    iqama_expiry_date: values.iqama_expiry_date,
    basic_salary: values.basic_salary === '' ? null : values.basic_salary,
    ...(isEdit ? { status: values.status } : {}),
    notes: nullIfEmpty(values.notes),
  }
}
