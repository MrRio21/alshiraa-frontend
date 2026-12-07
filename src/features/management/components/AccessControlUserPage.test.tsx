import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { MANAGEMENT_PERMISSIONS } from '../test/fixtures'
import { accessUserDetailFixture, superAdminDetailFixture } from '../test/accessControlFixtures'

const userState = vi.hoisted(() => ({
  data: null as unknown,
  isLoading: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

vi.mock('../hooks/useAccessControlUser', () => ({
  useAccessControlUser: () => userState,
}))

import { AccessControlUserPage } from './AccessControlUserPage'

function renderPage(initial = '/management/access-control/users/22') {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/management/access-control/users/:id" element={<AccessControlUserPage />} />
        <Route path="/management/audit" element={<div>سجل النشاط</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('AccessControlUserPage', () => {
  beforeEach(() => {
    seedAuthUser({ roles: ['manager'], permissions: [...MANAGEMENT_PERMISSIONS] })
    userState.data = accessUserDetailFixture
    userState.isLoading = false
    userState.isError = false
  })

  it('renders identity, roles, sources, and direct permission analysis', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByText('صلاحيات أحمد محمد')).toBeInTheDocument()
    expect(screen.getByText('ahmed@example.com')).toBeInTheDocument()
    expect(screen.getByText('موظف')).toBeInTheDocument()
    expect(screen.getAllByText('النقل').length).toBeGreaterThan(0)
    expect(screen.getAllByText('نقل').length).toBeGreaterThan(0)
    expect(
      screen.getByText('هذا العرض يوضح الصلاحيات ولا يقوم بتسجيل الدخول كمستخدم')
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'هذا العرض يوضح الصلاحيات العامة للحساب. بعض العمليات تعتمد أيضًا على المرحلة والقسم والموظف المسؤول عن المعاملة.'
      )
    ).toBeInTheDocument()
    expect(screen.getByText('عبر الأدوار')).toBeInTheDocument()
    expect(screen.getByText('صلاحيات مباشرة')).toBeInTheDocument()
    expect(screen.getByText('الصلاحيات الفعلية')).toBeInTheDocument()
    expect(screen.getByText(/الحساب لديه .* صلاحيات مباشرة/)).toBeInTheDocument()
    expect(screen.queryByText('يوجد خطر في الحساب')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /الشحنات/ }))
    expect(screen.getByText('عرض الشحنات')).toBeInTheDocument()
    expect(screen.getAllByText('نقل').length).toBeGreaterThan(0)
    expect(screen.getByText('زائدة عن الحاجة')).toBeInTheDocument()
    expect(
      screen.getByText('هذه الصلاحية مضافة مباشرة لكنها موجودة بالفعل من خلال الدور')
    ).toBeInTheDocument()
    expect(
      screen.getByText('هذه الصلاحية أضيفت مباشرة ولا تأتي من أي دور')
    ).toBeInTheDocument()
    expect(screen.queryByText('يمكنه تعديل كل شحنات الإدخال')).not.toBeInTheDocument()
  })

  it('shows a bypass banner for Super Admin without treating catalog counts as complete', () => {
    userState.data = superAdminDetailFixture
    renderPage('/management/access-control/users/1')
    expect(screen.getByText('هذا الحساب لديه تجاوز شامل لفحوصات الصلاحيات')).toBeInTheDocument()
    expect(screen.getByText(/مصدر التجاوز/)).toBeInTheDocument()
    expect(screen.getAllByText('حساب نظام').length).toBeGreaterThan(0)
    expect(screen.getByText('كتالوج غير مكتمل')).toBeInTheDocument()
    expect(screen.getByText('تجاوز شامل')).toBeInTheDocument()
    expect(screen.queryByText('القسم مفقود')).not.toBeInTheDocument()
  })

  it('links to the user audit history without fetching logs', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('link', { name: 'عرض سجل تغييرات المستخدم' }))
    expect(screen.getByText('سجل النشاط')).toBeInTheDocument()
  })
})
