import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { EmployeeFormPage } from './EmployeeFormPage'

const createEmployee = vi.fn()
const createDriver = vi.fn()

const titles = [
  { id: 1, code: 'ACC', name: 'محاسب', name_ar: 'محاسب', is_active: true, created_at: '', updated_at: '' },
  { id: 2, code: 'DRIVER', name: 'سائق', name_ar: 'سائق', is_active: true, created_at: '', updated_at: '' },
]

vi.mock('../hooks/useHr', () => ({
  useEmployee: () => ({ data: undefined, isLoading: false }),
  useCreateEmployee: () => ({ mutate: createEmployee, isPending: false }),
  useUpdateEmployee: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateHrDriver: () => ({ mutate: createDriver, isPending: false }),
  useJobTitles: () => ({ data: { data: titles }, isLoading: false }),
}))

vi.mock('./EmployeeAccountSection', () => ({
  NewEmployeeAccountSection: () => null,
  EmployeeAccountPanel: () => null,
}))

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/hr/employees/create']}>
      <Routes>
        <Route path="/hr/employees/create" element={<EmployeeFormPage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('EmployeeFormPage', () => {
  it('shows the compensation section only after picking the driver job title', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.queryAllByText('طريقة الحساب')).toHaveLength(0)
    const titleSelect = screen.getByRole('option', { name: 'سائق' }).closest('select') as HTMLSelectElement

    await user.selectOptions(titleSelect, '2')
    expect(screen.getAllByText('طريقة الحساب').length).toBeGreaterThan(0)

    await user.selectOptions(titleSelect, '1')
    expect(screen.queryAllByText('طريقة الحساب')).toHaveLength(0)
  })
})
