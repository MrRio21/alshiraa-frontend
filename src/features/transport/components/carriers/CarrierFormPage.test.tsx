import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { toast } from 'sonner'
import { describe, expect, it, vi } from 'vitest'
import { CarrierFormPage } from './CarrierFormPage'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}))

vi.mock('../../hooks/useTransportCarriers', () => ({
  useTransportCarrier: () => ({ data: null, isLoading: false }),
  useCreateTransportCarrier: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateTransportCarrier: () => ({ mutate: vi.fn(), isPending: false }),
}))

vi.mock('@/features/cities/components/CitySelect', () => ({
  CitySelect: () => <div>mock-city</div>,
}))

vi.mock('@/features/suppliers/components/SupplierSelect', () => ({
  SupplierSelect: () => <div data-testid="carrier-admin-supplier-select">mock-supplier-select</div>,
}))

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/transport/carriers/create']}>
        <CarrierFormPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('CarrierFormPage supplier linkage', () => {
  it('keeps Supplier configuration on Carrier master data', () => {
    renderPage()
    expect(screen.getByText('المورد المرتبط')).toBeInTheDocument()
    expect(screen.getByTestId('carrier-supplier-mode')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'اختيار مورد موجود' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'إنشاء مورد من بيانات شركة النقل' })).toBeInTheDocument()
  })

  it('shows a toast when required fields are missing instead of failing silently', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: 'إنشاء' }))
    expect(toast.error).toHaveBeenCalled()
    expect(screen.getByText('رمز الشركة مطلوب')).toBeInTheDocument()
    expect(screen.getByText('الاسم بالعربية مطلوب')).toBeInTheDocument()
  })
})
