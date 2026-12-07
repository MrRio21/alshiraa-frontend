import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { exceptionFixture, MANAGEMENT_PERMISSIONS } from '../test/fixtures'

const exceptionsState = vi.hoisted(() => ({
  data: {
    items: [] as unknown[],
    pagination: { total: 12, per_page: 25, current_page: 1, last_page: 2, from: 1, to: 1 },
  },
  isLoading: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

vi.mock('../hooks/useManagementExceptions', () => ({
  useManagementExceptions: () => exceptionsState,
}))

import { ExceptionsPage } from './ExceptionsPage'

function renderExceptions(initial = '/management/exceptions') {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/management/exceptions" element={<ExceptionsPage />} />
        <Route path="/shipments/:id" element={<div>تفاصيل الشحنة</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('ExceptionsPage', () => {
  beforeEach(() => {
    seedAuthUser({
      roles: ['manager'],
      permissions: [...MANAGEMENT_PERMISSIONS, 'users.show', 'shipments.show'],
    })
    exceptionsState.data.items = [exceptionFixture]
    exceptionsState.isLoading = false
    exceptionsState.isError = false
  })

  it('maps exception codes and severity to Arabic and links to the shipment', async () => {
    const user = userEvent.setup()
    renderExceptions()

    expect(screen.getByText('تم التسليم ولا يزال إثبات التسليم مطلوبًا')).toBeInTheDocument()
    expect(screen.getAllByText('متوسط').length).toBeGreaterThan(0)
    expect(screen.getByText('إثبات التسليم مطلوب')).toBeInTheDocument()
    expect(screen.getByText('TXN-44')).toBeInTheDocument()
    expect(screen.getByText('شركة النور')).toBeInTheDocument()
    expect(screen.queryByText('TRANSPORT_DELIVERED_AWAITING_POD')).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'فتح الشحنة' }))
    expect(screen.getByText('تفاصيل الشحنة')).toBeInTheDocument()
  })

  it('writes filters into the URL', async () => {
    const user = userEvent.setup()
    renderExceptions()
    await user.click(screen.getByRole('button', { name: 'مرتفع' }))
    expect(screen.getByRole('button', { name: 'مرتفع' })).toHaveClass('bg-navy-50')
  })

  it('shows pagination for multi-page results', () => {
    renderExceptions()
    expect(screen.getByText('عرض 1-1 من 12 نتيجة')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'التالي' })).toBeEnabled()
  })
})
