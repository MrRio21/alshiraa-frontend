import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DriverProfileFormPage } from './DriverProfileFormPage'

const updateProfile = vi.fn()

// One stable object: a fresh one per render would re-run the form reset forever.
const record = vi.hoisted(() => ({
      id: 5,
      employee_number: 'EMP-0005',
      name_ar: 'محمد السائق',
      name: 'محمد السائق',
      phone: '0551234567',
      status: 'active',
      created_at: '',
      updated_at: '',
      driver: {
        id: 9,
        driver_code: 'EMP-0005',
        compensation_type: 'salary',
        license_number: 'LIC-1',
        license_type: null,
        license_expiry_date: null,
        driver_card_number: null,
        driver_card_issue_date: null,
        driver_card_expiry_date: null,
        is_active: true,
        port_permits: [],
      },
    }))

vi.mock('../hooks/useDriverProfiles', () => ({
  useDriverProfile: () => ({
    data: record,
    isLoading: false,
  }),
  useUpdateDriverProfile: () => ({ mutate: updateProfile, isPending: false }),
}))

vi.mock('@/features/ports/components/PortSelect', () => ({ PortSelect: () => null }))

let canEditCode = false
vi.mock('@/features/transport/hooks/useCanEditDriverCode', () => ({ useCanEditDriverCode: () => canEditCode }))

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/driver-profiles/5/edit']}>
        <Routes>
          <Route path="/driver-profiles/:id/edit" element={<DriverProfileFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('DriverProfileFormPage', () => {
  beforeEach(() => {
    updateProfile.mockReset()
    canEditCode = false
  })

  it('saves the driver documents only (no HR fields); the code is locked', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByDisplayValue('LIC-1')).toBeInTheDocument()
    expect(screen.queryByText('الراتب الأساسي (ريال)')).not.toBeInTheDocument()
    expect(screen.getByDisplayValue('EMP-0005')).toHaveAttribute('readonly')

    const license = screen.getByDisplayValue('LIC-1')
    await user.clear(license)
    await user.type(license, 'LIC-2')
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    expect(updateProfile).toHaveBeenCalledTimes(1)
    expect(updateProfile.mock.calls[0][0]).toEqual({
      id: 5,
      data: expect.objectContaining({ driver_code: 'EMP-0005', license_number: 'LIC-2', port_permits: [] }),
    })
    expect(updateProfile.mock.calls[0][0].data).not.toHaveProperty('basic_salary')
  })

  it('a developer or super-admin can change the code', async () => {
    canEditCode = true
    const user = userEvent.setup()
    renderPage()

    const code = screen.getByDisplayValue('EMP-0005')
    expect(code).not.toHaveAttribute('readonly')
    await user.clear(code)
    await user.type(code, 'DRV-1')
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    expect(updateProfile.mock.calls[0][0].data).toMatchObject({ driver_code: 'DRV-1' })
  })
})
