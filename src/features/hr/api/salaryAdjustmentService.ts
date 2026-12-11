import { axiosInstance } from '@/lib/axios'
import { createTransportService } from '@/features/transport/api/createTransportService'
import type { SalaryAdjustment, SalaryAdjustmentInput, SalaryAdjustmentListParams } from '../types/salaryAdjustment.types'

const crud = createTransportService<SalaryAdjustment, SalaryAdjustmentInput, SalaryAdjustmentInput, SalaryAdjustmentListParams>(
  '/salary-adjustments'
)

/** Monthly salary additions / deductions (HR). */
export const salaryAdjustmentService = {
  ...crud,
  employeeOptions: async (): Promise<{ id: number; name: string }[]> => {
    const res = await axiosInstance.get<{ id: number; name: string }[]>('/salary-adjustments/employee-options')
    return res.data
  },
}
