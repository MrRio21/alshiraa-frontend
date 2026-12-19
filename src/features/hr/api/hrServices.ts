import { axiosInstance } from '@/lib/axios'
import { createTransportService } from '@/features/transport/api/createTransportService'
import type {
  Employee,
  EmployeeAccountCandidate,
  EmployeeAccountInput,
  EmployeeContract,
  EmployeeContractInput,
  EmployeeDocument,
  EmployeeIdentityFileKind,
  EmployeeUser,
  EmployeeInput,
  EmployeeListParams,
  JobTitle,
  JobTitleInput,
  JobTitleListParams,
  TerminateEmployeeInput,
} from '../types/hr.types'

export const jobTitleService = createTransportService<JobTitle, JobTitleInput, JobTitleInput, JobTitleListParams>(
  '/job-titles'
)

const employeeCrud = createTransportService<Employee, EmployeeInput, EmployeeInput, EmployeeListParams>('/employees')

const IDENTITY_FILE_FIELDS = ['iqama_file', 'passport_file', 'medical_insurance_file'] as const

function hasIdentityFile(data: EmployeeInput): boolean {
  return IDENTITY_FILE_FIELDS.some((field) => data[field] instanceof File)
}

/** Multipart body of the employee form: nested objects as `key[sub]`, null as '' (the API reads it as null). */
function employeeForm(data: EmployeeInput, method?: 'PUT'): FormData {
  const form = new FormData()
  const append = (key: string, value: unknown) => {
    if (value === undefined) return
    if (value instanceof File) form.append(key, value)
    else if (Array.isArray(value)) value.forEach((item, i) => append(`${key}[${i}]`, item))
    else if (value !== null && typeof value === 'object') {
      Object.entries(value).forEach(([sub, item]) => append(`${key}[${sub}]`, item))
    } else if (typeof value === 'boolean') form.append(key, value ? '1' : '0')
    else form.append(key, value === null ? '' : String(value))
  }
  Object.entries(data).forEach(([key, value]) => append(key, value))
  // PHP reads files only from POST bodies; Laravel takes the method from _method.
  if (method) form.append('_method', method)
  return form
}

/** Employees; the form goes as multipart only when it carries a copy of the iqama, passport or insurance. */
export const employeeService = {
  ...employeeCrud,
  create: async (data: EmployeeInput): Promise<Employee> => {
    if (!hasIdentityFile(data)) return employeeCrud.create(data)
    const res = await axiosInstance.post<Employee>('/employees', employeeForm(data), { timeout: 120_000 })
    return res.data
  },
  update: async (id: number, data: EmployeeInput): Promise<Employee> => {
    if (!hasIdentityFile(data)) return employeeCrud.update(id, data)
    const res = await axiosInstance.post<Employee>(`/employees/${id}`, employeeForm(data, 'PUT'), { timeout: 120_000 })
    return res.data
  },
  identityFilePath: (employeeId: number, kind: EmployeeIdentityFileKind): string =>
    `/employees/${employeeId}/identity-files/${kind}`,
} as const

/** Ending an employee's service, and bringing them back. */
export const employeeServiceStatus = {
  terminate: async (employeeId: number, data: TerminateEmployeeInput): Promise<Employee> => {
    const res = await axiosInstance.post<Employee>(`/employees/${employeeId}/terminate`, data)
    return res.data
  },
  reinstate: async (employeeId: number): Promise<Employee> => {
    const res = await axiosInstance.post<Employee>(`/employees/${employeeId}/reinstate`)
    return res.data
  },
} as const

/** Named files on an employee's record. */
export const employeeDocumentService = {
  list: async (employeeId: number): Promise<EmployeeDocument[]> => {
    const res = await axiosInstance.get<EmployeeDocument[]>(`/employees/${employeeId}/documents`)
    return res.data
  },
  upload: async (employeeId: number, name: string, file: File): Promise<EmployeeDocument> => {
    const form = new FormData()
    form.append('name', name)
    form.append('file', file)
    const res = await axiosInstance.post<EmployeeDocument>(`/employees/${employeeId}/documents`, form, { timeout: 120_000 })
    return res.data
  },
  filePath: (employeeId: number, documentId: number): string => `/employees/${employeeId}/documents/${documentId}/file`,
  remove: async (employeeId: number, documentId: number): Promise<void> => {
    await axiosInstance.delete(`/employees/${employeeId}/documents/${documentId}`)
  },
} as const

function contractForm(data: EmployeeContractInput): FormData {
  const form = new FormData()
  form.append('contract_number', data.contract_number ?? '')
  form.append('start_date', data.start_date)
  form.append('end_date', data.end_date ?? '')
  form.append('basic_salary', data.basic_salary)
  form.append('notes', data.notes ?? '')
  if (data.file) form.append('file', data.file)
  return form
}

/** Employment contracts (salary source for payroll) and the "expiring soon" list. */
export const employeeContractService = {
  list: async (employeeId: number): Promise<EmployeeContract[]> => {
    const res = await axiosInstance.get<EmployeeContract[]>(`/employees/${employeeId}/contracts`)
    return res.data
  },
  create: async (employeeId: number, data: EmployeeContractInput): Promise<EmployeeContract> => {
    const res = await axiosInstance.post<EmployeeContract>(`/employees/${employeeId}/contracts`, contractForm(data), { timeout: 120_000 })
    return res.data
  },
  update: async (employeeId: number, contractId: number, data: EmployeeContractInput): Promise<EmployeeContract> => {
    const res = await axiosInstance.post<EmployeeContract>(`/employees/${employeeId}/contracts/${contractId}`, contractForm(data), { timeout: 120_000 })
    return res.data
  },
  remove: async (employeeId: number, contractId: number): Promise<void> => {
    await axiosInstance.delete(`/employees/${employeeId}/contracts/${contractId}`)
  },
  filePath: (employeeId: number, contractId: number): string => `/employees/${employeeId}/contracts/${contractId}/file`,
  expiring: async (): Promise<EmployeeContract[]> => {
    const res = await axiosInstance.get<EmployeeContract[]>('/employee-contracts/expiring')
    return res.data
  },
  expiringCount: async (): Promise<number> => {
    const res = await axiosInstance.get<{ count: number }>('/employee-contracts/expiring/count')
    return res.data.count
  },
} as const

/** Login accounts for employees (create one, or list users available for linking). */
export const employeeAccountService = {
  create: async (employeeId: number, data: EmployeeAccountInput): Promise<Employee> => {
    const res = await axiosInstance.post<Employee>(`/employees/${employeeId}/account`, data)
    return res.data
  },
  /** Active employees without a login account (administration "create user"). */
  candidates: async (): Promise<EmployeeAccountCandidate[]> => {
    const res = await axiosInstance.get<EmployeeAccountCandidate[]>('/employees/account-candidates')
    return res.data
  },
  linkableUsers: async (): Promise<EmployeeUser[]> => {
    const res = await axiosInstance.get<EmployeeUser[]>('/employees/account-options')
    return res.data
  },
} as const
