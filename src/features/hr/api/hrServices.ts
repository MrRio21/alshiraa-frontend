import { axiosInstance } from '@/lib/axios'
import { createTransportService } from '@/features/transport/api/createTransportService'
import type {
  Employee,
  EmployeeAccountCandidate,
  EmployeeAccountInput,
  EmployeeUser,
  EmployeeInput,
  EmployeeListParams,
  HrDriver,
  HrDriverInput,
  HrDriverListParams,
  JobTitle,
  JobTitleInput,
  JobTitleListParams,
} from '../types/hr.types'

export const jobTitleService = createTransportService<JobTitle, JobTitleInput, JobTitleInput, JobTitleListParams>(
  '/job-titles'
)

export const employeeService = createTransportService<Employee, EmployeeInput, EmployeeInput, EmployeeListParams>(
  '/employees'
)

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

/** Company drivers (employee + driver data). The id is the employee id. */
export const hrDriverService = createTransportService<HrDriver, HrDriverInput, HrDriverInput, HrDriverListParams>(
  '/hr-drivers'
)
