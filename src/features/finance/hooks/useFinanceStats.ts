import { useQuery } from '@tanstack/react-query'
import { axiosInstance } from '@/lib/axios'

interface FinanceStats {
  monthly_revenue: number
  pending_invoices: number
  paid_invoices: number
}

export function useFinanceStats() {
  return useQuery({
    queryKey: ['financeStats'],
    queryFn: async () => {
      const response = await axiosInstance.get<FinanceStats>('/finance/stats')
      return response.data
    },
    staleTime: 1000 * 60 * 5,
  })
}
