import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { VehicleFormPage } from './VehicleFormPage'

const updateVehicle = vi.fn()

// One stable object: a fresh one per render would re-run the form reset forever.
const vehicle = vi.hoisted(() => ({
  id: 7,
  carrier_id: null,
  default_driver_id: null,
  vehicle_code: 'VEH-0007',
  plate_number: '1234',
  plate_type: null,
  vehicle_type: null,
  ownership_type: 'company',
  make: null,
  model: null,
  model_year: null,
  capacity_weight_kg: null,
  registration_number: 'REG-1',
  registration_expiry_date: '2027-08-01',
  registration_file_name: 'reg.pdf',
  insurance_policy_number: null,
  insurance_expiry_date: null,
  insurance_file_name: null,
  operating_card_number: null,
  operating_card_expiry_date: null,
  operating_card_file_name: null,
  port_permits: [{ id: 1, port_id: 3, permit_number: 'VP-1', issue_date: '2026-01-01', expiry_date: '2027-01-01' }],
  extra_papers: [
    { id: 4, name: 'شهادة الفحص الدوري', number: null, issue_date: null, expiry_date: '2027-05-01', notes: null, files: [{ id: 11, name: 'a.pdf', mime: null, size: null }] },
  ],
  is_active: true,
}))

vi.mock('../../hooks/useTransportVehicles', () => ({
  useTransportVehicle: () => ({ data: vehicle, isLoading: false }),
  useCreateTransportVehicle: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateTransportVehicle: () => ({ mutate: updateVehicle, isPending: false }),
}))
vi.mock('@/features/ports/components/PortSelect', () => ({ PortSelect: () => null }))
vi.mock('../shared/CarrierSelect', () => ({ CarrierSelect: () => null }))
vi.mock('../shared/TransportDriverSelect', () => ({ TransportDriverSelect: () => null }))

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/transport/vehicles/7/edit']}>
        <Routes>
          <Route path="/transport/vehicles/:id/edit" element={<VehicleFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('VehicleFormPage papers', () => {
  beforeEach(() => updateVehicle.mockReset())

  it('saves the insurance with a copy, keeps the permits and the saved card, and adds a named card', async () => {
    const user = userEvent.setup()
    renderPage()

    // Every card starts closed; opening one closes the one that was open.
    const insurance = screen.getByRole('button', { name: /تأمين المركبة/ })
    const registration = screen.getByRole('button', { name: /رخصة السير/ })
    expect(insurance).toHaveAttribute('aria-expanded', 'false')
    await user.click(registration)
    await user.click(insurance)
    expect(registration).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('reg.pdf')).toBeInTheDocument()

    await user.type(screen.getByLabelText('رقم وثيقة التأمين'), 'INS-9')
    await user.type(screen.getByLabelText('تاريخ الانتهاء', { selector: '#insurance_expiry_date' }), '2027-02-01')
    const copy = new File(['x'], 'ins.pdf', { type: 'application/pdf' })
    await user.upload(screen.getByLabelText(/مرفق التأمين/), copy)

    await user.click(screen.getByRole('button', { name: 'إضافة كارد' }))
    expect(insurance).toHaveAttribute('aria-expanded', 'false')
    await user.type(screen.getByLabelText(/اسم الكارد/, { selector: '#extra_papers\\.1\\.name' }), 'عقد الإيجار')
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    expect(updateVehicle).toHaveBeenCalledTimes(1)
    const data = updateVehicle.mock.calls[0][0].data
    expect(data).toMatchObject({
      registration_number: 'REG-1',
      registration_expiry_date: '2027-08-01',
      insurance_policy_number: 'INS-9',
      insurance_expiry_date: '2027-02-01',
      insurance_file: copy,
      port_permits: [{ port_id: 3, permit_number: 'VP-1', issue_date: '2026-01-01', expiry_date: '2027-01-01' }],
      extra_papers: [
        { id: 4, name: 'شهادة الفحص الدوري', expiry_date: '2027-05-01', files: [], removed_file_ids: [] },
        { name: 'عقد الإيجار', files: [], removed_file_ids: [] },
      ],
    })
    expect(data).not.toHaveProperty('registration_file')
  })

  it('opens the card holding an error on submit', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'إضافة كارد' }))
    await user.click(screen.getByRole('button', { name: /رخصة السير/ }))
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    expect(await screen.findByText('اكتب اسم الكارد')).toBeVisible()
    expect(updateVehicle).not.toHaveBeenCalled()
  })

  it('shows the vehicle and registration data as cards in the same accordion', async () => {
    const user = userEvent.setup()
    renderPage()

    const vehicleCard = screen.getByRole('button', { name: /بيانات المركبة/ })
    const istimara = screen.getByRole('button', { name: /بيانات الاستمارة/ })
    expect(vehicleCard).toHaveAttribute('aria-expanded', 'true')
    expect(istimara).toHaveAttribute('aria-expanded', 'false')

    await user.click(istimara)
    expect(istimara).toHaveAttribute('aria-expanded', 'true')
    expect(vehicleCard).toHaveAttribute('aria-expanded', 'false')

    // A missing plate number reopens the vehicle card on submit.
    await user.click(vehicleCard)
    await user.clear(screen.getAllByRole('textbox').find((input) => (input as HTMLInputElement).value === '1234')!)
    await user.click(istimara)
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
    expect(vehicleCard).toHaveAttribute('aria-expanded', 'true')
    expect(updateVehicle).not.toHaveBeenCalled()
  })
})
