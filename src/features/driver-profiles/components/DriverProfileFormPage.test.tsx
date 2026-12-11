import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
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

describe('DriverProfileFormPage', () => {
  it('saves the driver documents only (no HR fields)', async () => {
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/driver-profiles/5/edit']}>
          <Routes>
            <Route path="/driver-profiles/:id/edit" element={<DriverProfileFormPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByDisplayValue('LIC-1')).toBeInTheDocument()
    expect(screen.queryByText('الراتب الأساسي (ريال)')).not.toBeInTheDocument()

    const code = screen.getByDisplayValue('EMP-0005')
    await user.clear(code)
    await user.type(code, 'DRV-1')
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    expect(updateProfile).toHaveBeenCalledTimes(1)
    expect(updateProfile.mock.calls[0][0]).toEqual({
      id: 5,
      data: expect.objectContaining({ driver_code: 'DRV-1', license_number: 'LIC-1', port_permits: [] }),
    })
    expect(updateProfile.mock.calls[0][0].data).not.toHaveProperty('basic_salary')
  })
})
