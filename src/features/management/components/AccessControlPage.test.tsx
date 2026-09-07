import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { MANAGEMENT_PERMISSIONS } from '../test/fixtures'
import {
  accessOverviewFixture,
  accessUserFixture,
  fiveRoleCompareFixture,
  inactiveAssignedUserFixture,
  systemAccountUserFixture,
  twoRoleCompareFixture,
} from '../test/accessControlFixtures'

const overviewState = vi.hoisted(() => ({
  data: null as unknown,
  isLoading: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

const usersState = vi.hoisted(() => ({
  data: {
    items: [] as unknown[],
    pagination: { total: 12, per_page: 25, current_page: 1, last_page: 2, from: 1, to: 2 },
  },
  isLoading: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

const compareState = vi.hoisted(() => ({
  data: null as unknown,
  isLoading: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

vi.mock('../hooks/useAccessControlOverview', () => ({
  useAccessControlOverview: () => overviewState,
}))

vi.mock('../hooks/useAccessControlUsers', () => ({
  useAccessControlUsers: () => usersState,
}))

vi.mock('../hooks/useAccessControlRoleCompare', () => ({
  useAccessControlRoleCompare: () => compareState,
}))

vi.mock('../hooks/useAccessControlRoleOptions', () => ({
  useAccessControlRoleOptions: () => [
    'developer',
    'super-admin',
    'admin',
    'manager',
    'viewer',
    'client',
    'operator',
    'entry',
    'customer-service',
    'representative',
    'accounts',
    'transport',
  ],
}))

import { AccessControlPage } from './AccessControlPage'

function renderPage(initial = '/management/access-control') {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/management/access-control" element={<AccessControlPage />} />
        <Route path="/management/access-control/users/:id" element={<div>وصول المستخدم</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('AccessControlPage', () => {
  beforeEach(() => {
    seedAuthUser({ roles: ['manager'], permissions: [...MANAGEMENT_PERMISSIONS] })
    overviewState.data = accessOverviewFixture
    overviewState.isLoading = false
    overviewState.isError = false
    usersState.data.items = [accessUserFixture, inactiveAssignedUserFixture, systemAccountUserFixture]
    usersState.isLoading = false
    usersState.isError = false
    compareState.data = twoRoleCompareFixture
    compareState.isLoading = false
    compareState.isError = false
  })

  it('renders overview counts and attention items', () => {
    renderPage()
    expect(screen.getByText('التحكم في الوصول')).toBeInTheDocument()
    expect(screen.getByText('المستخدمون النشطون')).toBeInTheDocument()
    expect(screen.getByText('المستخدمون ذوو الصلاحيات الإدارية')).toBeInTheDocument()
    expect(screen.getByText('مستخدمون يحتاجون مراجعة')).toBeInTheDocument()
    expect(screen.getByText('مستخدمون لديهم صلاحيات مباشرة')).toBeInTheDocument()
    expect(screen.getByText('مستخدمون غير نشطين وما زالت لديهم معاملات')).toBeInTheDocument()
    expect(screen.getAllByText('بدون دور').length).toBeGreaterThan(0)
    expect(screen.getAllByText('موظفون بدون قسم').length).toBeGreaterThan(0)
    expect(screen.getByText('مديرون')).toBeInTheDocument()
  })

  it('does not render informational direct permissions as danger', () => {
    renderPage()
    expect(screen.getByText('معلومة')).toBeInTheDocument()
    expect(screen.getByText('مشكلة')).toBeInTheDocument()
    expect(screen.queryByText('يوجد خطر في الحساب')).not.toBeInTheDocument()
    expect(screen.queryByText('EMPLOYEE_WITHOUT_DEPARTMENT')).not.toBeInTheDocument()
    expect(screen.getByText('حساب نظام')).toBeInTheDocument()
  })

  it('writes filters into the URL and paginates', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.selectOptions(screen.getByDisplayValue('كل الحالات'), 'inactive')
    expect(screen.getByDisplayValue('غير نشط')).toBeInTheDocument()
    await user.selectOptions(screen.getByDisplayValue('كل الأدوار'), 'manager')
    expect(screen.getByRole('button', { name: 'التالي' })).toBeEnabled()
    expect(screen.getByText('عرض 1-2 من 12 نتيجة')).toBeInTheDocument()
  })

  it('opens user access from the table', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getAllByRole('link', { name: 'عرض الوصول' })[0])
    expect(screen.getByText('وصول المستخدم')).toBeInTheDocument()
  })

  it('shows two-role comparison when roles are selected', async () => {
    const user = userEvent.setup()
    renderPage('/management/access-control?tab=compare&compare_roles=manager,admin')
    expect(screen.getAllByText('مقارنة الأدوار').length).toBeGreaterThan(0)
    expect(screen.getByText('مشتركة')).toBeInTheDocument()
    expect(screen.getByText('فقط مدير')).toBeInTheDocument()
    expect(screen.getByText('فقط مدير النظام')).toBeInTheDocument()
    await user.click(screen.getByLabelText('إظهار الاختلافات فقط'))
    expect(screen.getByLabelText('إظهار الاختلافات فقط')).toBeChecked()
  })

  it('renders a 3-5 role permission matrix grouped by module', async () => {
    const user = userEvent.setup()
    compareState.data = fiveRoleCompareFixture
    renderPage('/management/access-control?tab=compare&compare_roles=manager,admin,super-admin')
    expect(screen.queryByText('مشتركة')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /المستخدمون/ }))
    expect(screen.getByText('المستخدمون — عرض القائمة')).toBeInTheDocument()
    expect(screen.getAllByText('✓').length).toBeGreaterThan(0)
    expect(screen.getAllByText('مدير النظام الأعلى').length).toBeGreaterThan(0)
  })
})
