import { axiosInstance } from '@/lib/axios'
import type { PayrollLine, PayrollPayInput, PayrollPreview, PayrollRunResult } from '../types/payroll.type'

const BASE = '/accounting/payroll'

/** مسير المرتبات: preview a month, pay all or some employees, one employee's computed pay. */
export const payrollService = {
  preview: async (month: string): Promise<PayrollPreview> => {
    const res = await axiosInstance.get<PayrollPreview>(`${BASE}/preview`, { params: { month } })
    return res.data
  },
  line: async (employeeId: number, month: string): Promise<PayrollLine | null> => {
    const res = await axiosInstance.get<PayrollLine | null>(`${BASE}/line`, { params: { employee_id: employeeId, month } })
    return res.data
  },
  pay: async (data: PayrollPayInput): Promise<PayrollRunResult> => {
    const res = await axiosInstance.post<PayrollRunResult>(`${BASE}/pay`, data, { timeout: 120_000 })
    return res.data
  },
}
