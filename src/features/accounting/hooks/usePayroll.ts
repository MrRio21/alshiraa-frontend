import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { payrollService, yardPayrollService } from '../api/payrollService'
import type { InvoiceSide } from '../constants/invoiceSides'
import type { PayrollPayInput } from '../types/payroll.type'

const payrollKeys = {
  all: [...accountingKeys.all, 'payroll'] as const,
  preview: (month: string, side: InvoiceSide, yardId: number | null) => [...payrollKeys.all, 'preview', side, yardId, month] as const,
  line: (employeeId: number, month: string) => [...payrollKeys.all, 'line', employeeId, month] as const,
}

/** The month's pay on one side; the yards' waits for its yard. */
export function usePayrollPreview(month: string, side: InvoiceSide = 'transport', yardId: number | null = null) {
  return useQuery({
    queryKey: payrollKeys.preview(month, side, yardId),
    queryFn: () => (side === 'yards' ? yardPayrollService.preview(month, yardId as number) : payrollService.preview(month)),
    enabled: /^\d{4}-\d{2}$/.test(month) && (side === 'transport' || yardId !== null),
  })
}

/** One employee's computed pay for the salary voucher form. */
export function usePayrollLine(employeeId: number | null, month: string, enabled = true) {
  return useQuery({
    queryKey: payrollKeys.line(employeeId ?? 0, month),
    queryFn: () => payrollService.line(employeeId as number, month),
    enabled: enabled && (employeeId ?? 0) > 0 && /^\d{4}-\d{2}$/.test(month),
  })
}

/** What makes up one employee's pay, loaded when the details are opened. */
export function usePayrollLineDetails(employeeId: number | null, month: string, enabled: boolean) {
  return useQuery({
    queryKey: [...payrollKeys.line(employeeId ?? 0, month), 'details'] as const,
    queryFn: () => payrollService.lineDetails(employeeId as number, month),
    enabled: enabled && (employeeId ?? 0) > 0 && /^\d{4}-\d{2}$/.test(month),
  })
}

/** The month's payroll runs, to print them. */
export function usePayrollRuns(month: string, side: InvoiceSide = 'transport', yardId: number | null = null) {
  return useQuery({
    queryKey: [...payrollKeys.all, 'runs', side, yardId, month],
    queryFn: () => (side === 'yards' ? yardPayrollService.runs(month, yardId as number) : payrollService.runs(month)),
    enabled: (side === 'transport' || yardId !== null) && /^\d{4}-\d{2}$/.test(month),
  })
}

export function usePayPayroll(side: InvoiceSide = 'transport') {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: PayrollPayInput) => (side === 'yards' ? yardPayrollService : payrollService).pay(data),
    onSuccess: (run) => {
      void queryClient.invalidateQueries({ queryKey: payrollKeys.all })
      void queryClient.invalidateQueries({ queryKey: [...accountingKeys.all, 'payment-vouchers'] })
      void queryClient.invalidateQueries({ queryKey: ['salary-adjustments'] })
      void queryClient.invalidateQueries({ queryKey: ['employee-advances'] })
      toast.success(`${t('تم صرف المرتبات')} — ${run.number} (${run.vouchers_count} ${t('سند')})`)
    },
    onError: (error: unknown) => {
      const fields = getValidationErrors(error)
      toast.error(fields ? Object.values(fields)[0]?.[0] ?? t('تعذر صرف المرتبات') : getErrorMessage(error, t('تعذر صرف المرتبات')))
    },
  })
}
