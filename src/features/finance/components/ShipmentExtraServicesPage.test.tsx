import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { ShipmentExtraServicesPage } from './ShipmentExtraServicesPage'
import type { ShipmentExtraService } from '../types/shipmentExtraService.type'

const { resolveTxn } = vi.hoisted(() => ({ resolveTxn: vi.fn() }))
const createService = vi.fn()
const expenseService = vi.fn()

vi.mock('@/features/extra-service-types/hooks/useExtraServiceTypes', () => ({
  useExtraServiceTypes: () => ({
    data: {
      data: [
        {
          id: 3,
          code: 'INSP',
          name_ar: 'فحص إضافي',
          name_en: 'Inspection',
          is_active: true,
        },
      ],
      meta: { current_page: 1, last_page: 1, per_page: 100, total: 1 },
    },
    isLoading: false,
  }),
}))

vi.mock('../utils/resolveShipmentByTransaction', () => ({
  resolveShipmentIdByTransactionNumber: resolveTxn,
}))

vi.mock('../hooks/useAccountsChart', () => ({
  useCashBankAccounts: () => ({
    data: [
      {
        id: 20,
        code: '1110',
        name_ar: 'الصندوق',
        is_header: true,
        children: [
          {
            id: 21,
            code: '1111',
            name_ar: 'الخزينة الرئيسية',
            is_header: false,
            is_active: true,
          },
        ],
      },
    ],
    isLoading: false,
  }),
}))

function makeService(overrides: Partial<ShipmentExtraService> = {}): ShipmentExtraService {
  return {
    id: 1,
    shipment_id: 44,
    shipment: { id: 44, transaction_number: 'CLC8001' },
    name: 'فحص إضافي',
    price: '150',
    currency_code: 'SAR',
    notes: null,
    is_invoiced: false,
    is_expensed: false,
    created_by: { id: 2, name: 'محاسب' },
    created_at: '2026-09-19T10:00:00Z',
    updated_at: '2026-09-19T10:00:00Z',
    ...overrides,
  }
}

vi.mock('../hooks/useShipmentExtraServices', async () => {
  const actual = await vi.importActual<typeof import('../hooks/useShipmentExtraServices')>(
    '../hooks/useShipmentExtraServices'
  )
  return {
    ...actual,
    useShipmentExtraServices: () => ({
      data: {
        data: [
          makeService(),
          makeService({
            id: 2,
            name: 'خدمة مفوترة',
            is_invoiced: true,
          }),
        ],
        meta: { current_page: 1, last_page: 1, per_page: 20, total: 2 },
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    }),
    useCreateShipmentExtraService: () => ({
      mutate: createService,
      isPending: false,
    }),
    useUpdateShipmentExtraService: () => ({
      mutate: vi.fn(),
      isPending: false,
    }),
    useDeleteShipmentExtraService: () => ({
      mutate: vi.fn(),
      isPending: false,
      variables: undefined,
    }),
    useExpenseShipmentExtraService: () => ({
      mutate: expenseService,
      isPending: false,
    }),
  }
})

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ShipmentExtraServicesPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('ShipmentExtraServicesPage', () => {
  beforeEach(() => {
    createService.mockReset()
    expenseService.mockReset()
    resolveTxn.mockReset()
    resolveTxn.mockResolvedValue(44)
    seedAuthUser({
      permissions: [
        'shipment-extra-services.index',
        'shipment-extra-services.store',
        'shipment-extra-services.update',
        'shipment-extra-services.destroy',
        'shipment-extra-services.expense',
      ],
    })
  })

  it('lists extra services and posts company expense from cash', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByRole('heading', { name: 'خدمات إضافية' })).toBeInTheDocument()
    expect(screen.getByText('فحص إضافي')).toBeInTheDocument()
    expect(screen.getAllByText('CLC8001').length).toBeGreaterThan(0)
    expect(screen.getByText('غير مفوترة')).toBeInTheDocument()
    expect(screen.getByText('مفوترة', { exact: true })).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'تسجيل مصروف' })[0])
    await user.clear(screen.getByTestId('extra-expense-amount'))
    await user.type(screen.getByTestId('extra-expense-amount'), '150')
    await user.selectOptions(screen.getByLabelText('الصندوق أو البنك'), '20')
    await user.selectOptions(screen.getByLabelText('الحساب الفرعي (ترحيل)'), '21')
    await user.click(screen.getByTestId('confirm-extra-expense'))

    expect(expenseService).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        amount: 150,
        account_id: 21,
      }),
      expect.any(Object)
    )
  })

  it('creates an extra service against a shipment', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'إضافة خدمة' }))
    await user.type(screen.getByTestId('extra-service-txn'), 'CLC8001')
    await user.selectOptions(screen.getByTestId('extra-service-type'), '3')
    await user.type(screen.getByTestId('extra-service-price'), '80')
    await user.click(screen.getByTestId('save-extra-service'))

    expect(resolveTxn).toHaveBeenCalledWith('CLC8001')
    expect(createService).toHaveBeenCalledWith(
      {
        shipment_id: 44,
        extra_service_type_id: 3,
        transaction_number: 'CLC8001',
        name: 'فحص إضافي',
        price: 80,
        notes: null,
      },
      expect.any(Object)
    )
  })
})
