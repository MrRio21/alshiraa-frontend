import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DriverFormPage } from './DriverFormPage'

const updateDriver = vi.fn()

// One stable object: a fresh one per render would re-run the form reset forever.
const driver = vi.hoisted(() => ({
  id: 9,
  carrier_id: null,
  employee_id: 5,
  is_managed_by_hr: true,
  driver_code: 'EMP-0005',
  name_ar: 'محمد السائق',
  name_en: null,
  phone: '0551234567',
  identity_number: '2123456789',
  license_number: 'LIC-1',
  license_expiry_date: '2027-05-01',
  license_file_name: 'licence.pdf',
  driver_card_number: null,
  driver_card_issue_date: null,
  driver_card_expiry_date: null,
  driver_card_file_name: null,
  driver_type: 'company',
  is_active: true,
  port_permits: [{ id: 1, port_id: 3, permit_number: 'P-1', issue_date: '2026-01-01', expiry_date: '2027-01-01' }],
  extra_papers: [
    {
      id: 4,
      name: 'شهادة الفحص الطبي',
      number: 'MED-1',
      issue_date: null,
      expiry_date: '2027-03-01',
      notes: null,
      files: [
        { id: 11, name: 'keep.pdf', mime: 'application/pdf', size: 10 },
        { id: 12, name: 'drop.pdf', mime: 'application/pdf', size: 10 },
      ],
    },
  ],
}))

vi.mock('../../hooks/useTransportDrivers', () => ({
  useTransportDriver: () => ({ data: driver, isLoading: false }),
  useCreateTransportDriver: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateTransportDriver: () => ({ mutate: updateDriver, isPending: false }),
}))
vi.mock('@/features/ports/components/PortSelect', () => ({ PortSelect: () => null }))
vi.mock('../shared/CarrierSelect', () => ({ CarrierSelect: () => null }))
vi.mock('../../hooks/useCanEditDriverCode', () => ({ useCanEditDriverCode: () => false }))

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/transport/drivers/9/edit']}>
        <Routes>
          <Route path="/transport/drivers/:id/edit" element={<DriverFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('DriverFormPage papers', () => {
  beforeEach(() => updateDriver.mockReset())

  it('saves only the papers of an HR driver, with the operating card and a new licence copy', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByText('licence.pdf')).toBeInTheDocument()
    expect(screen.getByDisplayValue('P-1')).toBeInTheDocument()

    // Every card starts closed; opening one closes the one that was open.
    const cardHeader = screen.getByRole('button', { name: /كارت تشغيل السائق/ })
    expect(cardHeader).toHaveAttribute('aria-expanded', 'false')
    await user.click(screen.getByRole('button', { name: /^الرخصة/ }))
    await user.click(cardHeader)
    expect(cardHeader).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /^الرخصة/ })).toHaveAttribute('aria-expanded', 'false')

    await user.type(screen.getByLabelText('رقم كارت التشغيل'), 'CARD-7')
    await user.type(screen.getByLabelText('تاريخ الإصدار', { selector: '#driver_card_issue_date' }), '2026-02-01')
    await user.type(screen.getByLabelText('تاريخ الانتهاء', { selector: '#driver_card_expiry_date' }), '2027-02-01')
    await user.click(screen.getByRole('button', { name: /^الرخصة/ }))
    const copy = new File(['x'], 'new-licence.pdf', { type: 'application/pdf' })
    await user.upload(screen.getByLabelText(/مرفق الرخصة/), copy)
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    expect(updateDriver).toHaveBeenCalledTimes(1)
    expect(updateDriver.mock.calls[0][0]).toEqual({
      id: 9,
      data: {
        driver_code: 'EMP-0005',
        license_number: 'LIC-1',
        license_expiry_date: '2027-05-01',
        driver_card_number: 'CARD-7',
        driver_card_issue_date: '2026-02-01',
        driver_card_expiry_date: '2027-02-01',
        port_permits: [{ port_id: 3, permit_number: 'P-1', issue_date: '2026-01-01', expiry_date: '2027-01-01' }],
        extra_papers: [
          { id: 4, name: 'شهادة الفحص الطبي', number: 'MED-1', issue_date: null, expiry_date: '2027-03-01', notes: null, files: [], removed_file_ids: [] },
        ],
        license_file: copy,
      },
    })
  })

  it('rejects an operating card that expires before it was issued', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: /كارت تشغيل السائق/ }))
    await user.type(screen.getByLabelText('تاريخ الإصدار', { selector: '#driver_card_issue_date' }), '2026-05-01')
    await user.type(screen.getByLabelText('تاريخ الانتهاء', { selector: '#driver_card_expiry_date' }), '2026-04-01')
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    expect(await screen.findByText('تاريخ الانتهاء قبل تاريخ الإصدار')).toBeInTheDocument()
    expect(updateDriver).not.toHaveBeenCalled()
  })

  it('adds a named card with files, removes a saved file, and opens a card with an error', async () => {
    const user = userEvent.setup()
    renderPage()

    // The saved card is listed closed, with its name as the title.
    const saved = screen.getByRole('button', { name: /شهادة الفحص الطبي/ })
    await user.click(saved)
    await user.click(screen.getAllByRole('button', { name: 'إزالة الملف' })[1])
    expect(screen.queryByText('drop.pdf')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'إضافة كارد' }))
    // The new card opens (and the saved one closes).
    expect(saved).toHaveAttribute('aria-expanded', 'false')
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
    expect(await screen.findByText('اكتب اسم الكارد')).toBeInTheDocument()
    expect(updateDriver).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/اسم الكارد/, { selector: '#extra_papers\\.1\\.name' }), 'دورة السلامة')
    const files = [new File(['a'], 'a.pdf', { type: 'application/pdf' }), new File(['b'], 'b.png', { type: 'image/png' })]
    await user.upload(screen.getByLabelText('الملفات', { selector: '#extra_papers\\.1\\.files' }), files)
    expect(screen.getByText('b.png')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    expect(updateDriver).toHaveBeenCalledTimes(1)
    expect(updateDriver.mock.calls[0][0].data.extra_papers).toEqual([
      { id: 4, name: 'شهادة الفحص الطبي', number: 'MED-1', issue_date: null, expiry_date: '2027-03-01', notes: null, files: [], removed_file_ids: [12] },
      { name: 'دورة السلامة', number: null, issue_date: null, expiry_date: null, notes: null, files, removed_file_ids: [] },
    ])
  })

  it('shows the basic data as the first card of the accordion, open at first', async () => {
    const user = userEvent.setup()
    renderPage()

    const basic = screen.getByRole('button', { name: /المعلومات الأساسية/ })
    const license = screen.getByRole('button', { name: /^الرخصة/ })
    expect(basic).toHaveAttribute('aria-expanded', 'true')
    expect(license).toHaveAttribute('aria-expanded', 'false')

    await user.click(license)
    expect(license).toHaveAttribute('aria-expanded', 'true')
    expect(basic).toHaveAttribute('aria-expanded', 'false')
    // Closed, the card shows the driver code.
    expect(basic).toHaveTextContent('EMP-0005')
  })
})
