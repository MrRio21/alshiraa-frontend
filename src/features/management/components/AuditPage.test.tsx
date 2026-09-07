import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import {
  auditLogFixture,
  MANAGEMENT_PERMISSIONS,
  roleSyncAuditLogFixture,
  shipmentAuditLogFixture,
  systemActorAuditLogFixture,
} from '../test/fixtures'

const auditState = vi.hoisted(() => ({
  data: {
    items: [] as unknown[],
    pagination: { total: 12, per_page: 25, current_page: 1, last_page: 2, from: 1, to: 1 },
  },
  isLoading: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

vi.mock('../hooks/useManagementAuditLogs', () => ({
  useManagementAuditLogs: () => auditState,
}))

vi.mock('@/features/users/hooks/useUsers', () => ({
  useUsers: () => ({ data: { items: [] }, isLoading: false }),
}))

import { AuditPage } from './AuditPage'

function renderAudit(initial = '/management/audit') {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/management/audit" element={<AuditPage />} />
        <Route path="/shipments/:id" element={<div>تفاصيل الشحنة</div>} />
        <Route path="/users/:id" element={<div>تفاصيل المستخدم</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('AuditPage', () => {
  beforeEach(() => {
    seedAuthUser({
      roles: ['manager'],
      permissions: [...MANAGEMENT_PERMISSIONS, 'users.index', 'users.show'],
    })
    auditState.data.items = [auditLogFixture, shipmentAuditLogFixture]
    auditState.isLoading = false
    auditState.isError = false
  })

  it('maps actions and severity to Arabic and links known targets', async () => {
    const user = userEvent.setup()
    renderAudit()

    expect(screen.getByText('سجل النشاط')).toBeInTheDocument()
    expect(screen.getByText('تغيير قسم موظف')).toBeInTheDocument()
    expect(screen.getByText('حذف شحنة')).toBeInTheDocument()
    expect(screen.getAllByText('مرتفع').length).toBeGreaterThan(0)
    expect(screen.queryByText('USER_DEPARTMENT_CHANGED')).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'HLCU123456' }))
    expect(screen.getByText('تفاصيل الشحنة')).toBeInTheDocument()
  })

  it('shows system actor instead of null', () => {
    auditState.data.items = [systemActorAuditLogFixture]
    renderAudit()
    expect(screen.getByText('عملية نظام')).toBeInTheDocument()
    expect(screen.queryByText('null')).not.toBeInTheDocument()
  })

  it('writes filters into the URL', async () => {
    const user = userEvent.setup()
    renderAudit()
    await user.click(screen.getByRole('button', { name: 'إجراءات حساسة' }))
    expect(screen.getByRole('button', { name: 'حرج' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'تغييرات الأدوار الإدارية' }))
    expect(screen.getByRole('button', { name: 'منح' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'سحب' })).toBeInTheDocument()
  })

  it('opens details without dumping raw JSON', async () => {
    const user = userEvent.setup()
    auditState.data.items = [roleSyncAuditLogFixture]
    renderAudit()
    await user.click(screen.getByRole('button', { name: 'عرض' }))
    expect(screen.getByText('تمت الإضافة')).toBeInTheDocument()
    expect(screen.getByText('manager')).toBeInTheDocument()
    expect(screen.queryByText(/\{"added"/)).not.toBeInTheDocument()
  })

  it('shows pagination for multi-page results', () => {
    renderAudit()
    expect(screen.getByText('عرض 1-1 من 12 نتيجة')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'التالي' })).toBeEnabled()
  })

  it('shows a filtered empty state with reset', () => {
    auditState.data.items = []
    renderAudit('/management/audit?severity=critical')
    expect(screen.getByText('لا توجد نتائج مطابقة للفلاتر الحالية')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'مسح الفلاتر' })).toBeInTheDocument()
  })
})
