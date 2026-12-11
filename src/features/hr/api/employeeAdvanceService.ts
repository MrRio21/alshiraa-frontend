import { axiosInstance } from '@/lib/axios'
import { createTransportService } from '@/features/transport/api/createTransportService'
import type {
  EmployeeAdvance,
  EmployeeAdvanceDebt,
  EmployeeAdvanceInput,
  EmployeeAdvanceListParams,
} from '../types/employeeAdvance.types'

const crud = createTransportService<EmployeeAdvance, EmployeeAdvanceInput, EmployeeAdvanceInput, EmployeeAdvanceListParams>(
  '/employee-advances'
)

/** Advance requests (طلبات السلف). */
export const employeeAdvanceService = {
  ...crud,
  cancel: async (id: number): Promise<EmployeeAdvance> => {
    const res = await axiosInstance.post<EmployeeAdvance>(`/employee-advances/${id}/cancel`)
    return res.data
  },
  /** Active employees for the request form. */
  employeeOptions: async (): Promise<{ id: number; name: string }[]> => {
    const res = await axiosInstance.get<{ id: number; name: string }[]>('/employee-advances/employee-options')
    return res.data
  },
  /** What the employee still owes / asked for, shown before a new request. */
  debt: async (employeeId: number, exceptId?: number | null): Promise<EmployeeAdvanceDebt> => {
    const res = await axiosInstance.get<EmployeeAdvanceDebt>('/employee-advances/debt', {
      params: { employee_id: employeeId, except_id: exceptId ?? undefined },
    })
    return res.data
  },
}
