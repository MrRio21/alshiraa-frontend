import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { salaryAdjustmentService } from '../../api/salaryAdjustmentService'
import type { SalaryAdjustment } from '../../types/salaryAdjustment.types'
import { SalaryAdjustmentsListPage } from './SalaryAdjustmentsListPage'

const row = (id: number, locked: boolean): SalaryAdjustment => ({
  id, employee_id: 9, employee: { id: 9, employee_number: 'EMP-0009', name: 'سعيد' }, month: '2026-12', kind: 'addition',
  title: locked ? 'مكافأة نوفمبر' : 'مكافأة', amount: '250.00', notes: null, locked, created_at: '', updated_at: '',
})

describe('SalaryAdjustmentsListPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    seedAuthUser({ roles: ['admin'], permissions: ['salary-adjustments.index', 'salary-adjustments.store', 'salary-adjustments.update', 'salary-adjustments.destroy'] })
    vi.spyOn(salaryAdjustmentService, 'getAll').mockResolvedValue({
      data: [row(1, false), row(2, true)],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 2, from: 1, to: 2 },
    } as never)
    vi.spyOn(salaryAdjustmentService, 'employeeOptions').mockResolvedValue([{ id: 9, name: 'EMP-0009 — سعيد' }])
  })

  it('a paid month is locked; a new line is saved for the chosen employee and month', async () => {
    const create = vi.spyOn(salaryAdjustmentService, 'create').mockResolvedValue(row(3, false))
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <SalaryAdjustmentsListPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(await screen.findByText('مكافأة نوفمبر')).toBeInTheDocument()
    expect(screen.getAllByTitle('تعديل')).toHaveLength(1)
    expect(screen.getByText('اتصرف')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'إضافة بند' }))
    await user.click(await screen.findByLabelText(/الموظف/))
    await user.click(await screen.findByRole('option', { name: /سعيد/ }))
    await user.type(screen.getByLabelText(/البند/), 'غياب')
    await user.selectOptions(screen.getByRole('dialog').querySelector('#sa-kind') as HTMLSelectElement, 'deduction')
    await user.type(screen.getByLabelText(/المبلغ/), '100')
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    await waitFor(() => expect(create).toHaveBeenCalled())
    expect(create.mock.calls[0][0]).toMatchObject({ employee_id: 9, kind: 'deduction', title: 'غياب', amount: 100 })
  })
})
