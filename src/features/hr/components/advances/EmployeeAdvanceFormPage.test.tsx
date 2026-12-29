import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { employeeAdvanceService } from '../../api/employeeAdvanceService'
import { EmployeeAdvanceFormPage } from './EmployeeAdvanceFormPage'

function renderPage() {
  seedAuthUser({ roles: ['admin'], permissions: ['employee-advances.index', 'employee-advances.store'] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/hr/advances/create']}>
        <Routes>
          <Route path="/hr/advances/create" element={<EmployeeAdvanceFormPage />} />
          <Route path="/hr/advances" element={<p>list</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('EmployeeAdvanceFormPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(employeeAdvanceService, 'employeeOptions').mockResolvedValue([{ id: 9, name: 'EMP-0009 — سعيد' }])
    vi.spyOn(employeeAdvanceService, 'debt').mockResolvedValue({
      paid_remaining: '600.00',
      pending_total: '0.00',
      total: '600.00',
      advances: [{ id: 1, number: 'ADV-000001', status: 'paid', amount: '1000.00', remaining: '600.00', installments_left: 2 }],
    })
  })

  it('shows the employee debt, splits whole installments and blocks a wrong total', async () => {
    const create = vi.spyOn(employeeAdvanceService, 'create').mockResolvedValue({} as never)
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByLabelText(/الموظف/))
    await user.click(await screen.findByRole('option', { name: /سعيد/ }))
    expect(await screen.findByTestId('advance-debt')).toHaveTextContent('ADV-000001')

    await user.type(screen.getByLabelText(/مبلغ السلفة/), '1000')
    await user.clear(screen.getByLabelText(/عدد الأقساط/))
    await user.type(screen.getByLabelText(/عدد الأقساط/), '3')
    expect(screen.getByLabelText('قسط 1')).toHaveValue('333')
    expect(screen.getByLabelText('قسط 3')).toHaveValue('334')

    await user.clear(screen.getByLabelText('قسط 1'))
    await user.type(screen.getByLabelText('قسط 1'), '300')
    await user.click(screen.getByRole('button', { name: 'إرسال للحسابات' }))
    expect(screen.getByText('يجب أن يساوي مجموع الأقساط مبلغ السلفة')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('قسط 3'))
    await user.type(screen.getByLabelText('قسط 3'), '367')
    await user.click(screen.getByRole('button', { name: 'إرسال للحسابات' }))
    await waitFor(() => expect(create).toHaveBeenCalled())
    expect(create.mock.calls[0][0]).toMatchObject({ employee_id: 9, amount: 1000, installments_count: 3, installments: [300, 333, 367] })
  })
})
