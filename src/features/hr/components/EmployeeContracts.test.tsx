import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { ReactNode } from 'react'
import { seedAuthUser } from '@/test/authFixtures'
import { NavItemBadge } from '@/components/layout/NavItemBadge'
import { employeeContractService } from '../api/hrServices'
import type { Employee, EmployeeContract } from '../types/hr.types'
import { EmployeeContractsPanel } from './EmployeeContractsPanel'
import { ExpiringContractsPage } from './ExpiringContractsPage'

const employee: Employee = {
  id: 7, employee_number: 'EMP-0007', name_ar: 'سارة', name_en: null, name: 'سارة', phone: '0500000000', nationality: null,
  job_title_id: 1, hire_date: '2024-05-01', iqama_number: '2123456789', iqama_expiry_date: '2027-01-01', basic_salary: '4000.00',
  currency_code: 'SAR', status: 'active', user_id: null, notes: null, created_at: '', updated_at: '',
}

const contract = (extra: Partial<EmployeeContract> = {}): EmployeeContract => ({
  id: 1, employee_id: 7, contract_number: 'C-1', start_date: '2026-01-01', end_date: '2026-12-31', basic_salary: '4000.00',
  notes: null, has_file: false, file_name: null, state: 'active', days_left: 19, ...extra,
})

const ALL = ['employee-contracts.index', 'employee-contracts.store', 'employee-contracts.update', 'employee-contracts.destroy']

function renderWith(node: ReactNode, permissions: string[]) {
  seedAuthUser({ roles: ['admin'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{node}</MemoryRouter>
    </QueryClientProvider>
  )
}

afterEach(() => vi.restoreAllMocks())

describe('EmployeeContractsPanel', () => {
  it('lists contracts with the current salary and adds an open-ended renewal', async () => {
    vi.spyOn(employeeContractService, 'list').mockResolvedValue([contract()])
    const create = vi.spyOn(employeeContractService, 'create').mockResolvedValue(contract({ id: 2 }))
    const user = userEvent.setup()
    renderWith(<EmployeeContractsPanel employee={employee} />, ALL)

    const row = await screen.findByTestId('contract-1')
    expect(within(row).getByText('ساري')).toBeInTheDocument()
    expect(screen.getByTestId('current-salary')).toHaveTextContent('4,000 SAR')

    await user.click(screen.getByRole('button', { name: 'إضافة عقد' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    expect(screen.getByText('أدخل المرتب الأساسي')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('تاريخ بداية العقد'), '2027-01-01')
    await user.type(screen.getByLabelText('المرتب الأساسي (ريال)'), '5000')
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(7, {
        contract_number: null, start_date: '2027-01-01', end_date: null, basic_salary: '5000', notes: null, file: null,
      })
    )
  })

  it('shows "no contract" and hides the actions without the write permissions', async () => {
    vi.spyOn(employeeContractService, 'list').mockResolvedValue([])
    renderWith(<EmployeeContractsPanel employee={{ ...employee, basic_salary: null }} />, ['employee-contracts.index'])

    expect(await screen.findByText('لا توجد عقود')).toBeInTheDocument()
    expect(screen.getByTestId('current-salary')).toHaveTextContent('لا يوجد عقد ساري')
    expect(screen.queryByRole('button', { name: 'إضافة عقد' })).not.toBeInTheDocument()
  })
})

describe('expiring contracts', () => {
  it('lists the contracts ending soon with a link to renew', async () => {
    vi.spyOn(employeeContractService, 'expiring').mockResolvedValue([
      contract({ days_left: 12, employee: { id: 7, employee_number: 'EMP-0007', name: 'سارة', job_title: 'محاسب', is_driver: false } }),
    ])
    renderWith(<ExpiringContractsPage />, ['employee-contracts.index'])

    const row = await screen.findByTestId('expiring-1')
    expect(within(row).getByText('سارة')).toBeInTheDocument()
    expect(within(row).getByText('12 يوم')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'تجديد' })).toHaveAttribute('href', '/hr/employees/7/edit')
  })

  it('the nav badge shows «جديد» only while some contract is expiring', async () => {
    const count = vi.spyOn(employeeContractService, 'expiringCount').mockResolvedValue(2)
    const { unmount } = renderWith(<NavItemBadge badge="expiring-contracts" />, ['employee-contracts.index'])
    expect(await screen.findByTestId('nav-badge-new')).toHaveTextContent('جديد')
    unmount()

    count.mockResolvedValue(0)
    renderWith(<NavItemBadge badge="expiring-contracts" />, ['employee-contracts.index'])
    await waitFor(() => expect(count).toHaveBeenCalledTimes(2))
    expect(screen.queryByTestId('nav-badge-new')).not.toBeInTheDocument()
  })
})
