import { axiosInstance } from '@/lib/axios'
import type { PayrollLine, PayrollLineDetails, PayrollPayInput, PayrollPreview, PayrollRunResult } from '../types/payroll.type'
import type { PayrollRunRef } from '../types/paySlip.type'

const BASE = '/accounting/payroll'

const YARDS = '/accounting/yard-payroll'

/** The payroll of one yard's employees, paid by the yard. */
export const yardPayrollService = {
  preview: async (month: string, yardId: number): Promise<PayrollPreview> => {
    const res = await axiosInstance.get<PayrollPreview>(`${YARDS}/preview`, { params: { month, yard_id: yardId } })
    return res.data
  },
  runs: async (month: string, yardId: number): Promise<PayrollRunRef[]> => {
    const res = await axiosInstance.get<PayrollRunRef[]>(`${YARDS}/runs`, { params: { month, yard_id: yardId } })
    return res.data
  },
  runPdfPath: (id: number): string => `${YARDS}/runs/${id}/pdf`,
  pay: async (data: PayrollPayInput): Promise<PayrollRunResult> => {
    const res = await axiosInstance.post<PayrollRunResult>(`${YARDS}/pay`, data, { timeout: 120_000 })
    return res.data
  },
}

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
  /** What makes up one employee's pay of the month. */
  lineDetails: async (employeeId: number, month: string): Promise<PayrollLineDetails | null> => {
    const res = await axiosInstance.get<PayrollLineDetails | null>(`${BASE}/line/details`, { params: { employee_id: employeeId, month } })
    return res.data
  },
  /** The month's payroll runs (paid together). */
  runs: async (month: string): Promise<PayrollRunRef[]> => {
    const res = await axiosInstance.get<PayrollRunRef[]>(`${BASE}/runs`, { params: { month } })
    return res.data
  },
  runPdfPath: (id: number): string => `${BASE}/runs/${id}/pdf`,
  pay: async (data: PayrollPayInput): Promise<PayrollRunResult> => {
    const res = await axiosInstance.post<PayrollRunResult>(`${BASE}/pay`, data, { timeout: 120_000 })
    return res.data
  },
}
