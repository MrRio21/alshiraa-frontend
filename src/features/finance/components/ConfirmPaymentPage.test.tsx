import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConfirmPaymentPage } from './ConfirmPaymentPage'

const { mutate, previewItems, cashBankHeaders } = vi.hoisted(() => ({
  mutate: vi.fn(),
  previewItems: [
    {
      id: 1,
      shipment_charge_id: 10,
      shipment_id: 44,
      status: 'pending',
      requested_by: 1,
      assigned_accountant_id: null,
      requested_at: '2026-09-19T10:00:00Z',
      paid_at: null,
      paid_by: null,
      notes: null,
      created_at: '2026-09-19T10:00:00Z',
      updated_at: '2026-09-19T10:00:00Z',
      transaction_number: 'TXN-100',
      client: { id: 3, name_ar: 'عميل الاختبار' },
      charge_type: { id: 8, name_ar: 'رسوم جمركية' },
      shipment_charge: {
        id: 10,
        shipment_id: 44,
        amount: '250',
        currency_code: 'SAR',
      },
    },
  ],
  cashBankHeaders: [
    {
      id: 20,
      code: '1110',
      name_ar: 'الصندوق',
      is_header: true,
      children: [
        {
          id: 21,
          code: '11101',
          name_ar: 'صندوق الرياض',
          is_header: false,
          is_active: true,
        },
      ],
    },
  ],
}))

vi.mock('../hooks/usePaymentRequests', () => ({
  useConfirmPaymentPreview: () => ({
    data: { items: previewItems },
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}))

vi.mock('../hooks/useAccountsChart', () => ({
  useCashBankAccounts: () => ({
    data: cashBankHeaders,
    isLoading: false,
  }),
}))

vi.mock('../hooks/useMarkPaymentRequestPaid', () => ({
  useConfirmPayment: () => ({
    mutate,
    isPending: false,
  }),
}))

describe('ConfirmPaymentPage', () => {
  beforeEach(() => {
    mutate.mockClear()
  })

  it('auto-selects the only cash account and confirms the charge amount', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/ar/finance/payment-requests/confirm?ids=1']}>
        <ConfirmPaymentPage />
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { name: 'تأكيد السداد' })).toBeInTheDocument()
    expect(screen.getByTestId('confirm-item-1')).toHaveTextContent('رسوم جمركية')
    expect(screen.getByTestId('confirm-amount-1')).toHaveValue(250)
    expect(screen.getByTestId('pay-header')).toHaveValue('20')
    expect(screen.getByTestId('pay-child')).toHaveValue('21')
    expect(screen.getByTestId('confirm-account-hint')).toHaveTextContent('11101')
    expect(screen.getByTestId('confirm-submit')).toBeEnabled()

    await user.click(screen.getByTestId('confirm-submit'))
    expect(mutate).toHaveBeenCalledWith(
      {
        account_id: 21,
        notes: undefined,
        receipt: null,
        items: [{ id: 1, amount: 250 }],
      },
      expect.any(Object)
    )
  })
})
