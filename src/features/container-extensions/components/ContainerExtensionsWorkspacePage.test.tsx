import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { filterNavItemsByPermission, getModuleNav } from '@/config/moduleNavigation'
import { DASHBOARD_MODULES, filterDashboardModules } from '@/features/dashboard/constants/modules'
import { useAuthStore } from '@/store/authStore'
import ContainerExtensionsWorkspacePage from '../components/ContainerExtensionsWorkspacePage'
import { workspaceResponse, workspaceShipment } from '../test/fixtures'

const workspaceMock = vi.fn()

vi.mock('../hooks/useContainerExtensions', () => ({
  useContainerExtensionWorkspace: (params: unknown) => {
    workspaceMock(params)
    return {
      data: workspaceResponse({
        shipments: {
          items: [
            workspaceShipment({
              nearest_return_deadline: '2026-09-22',
              overdue_containers_count: 1,
              due_within_3_days_count: 2,
            }),
          ],
          pagination: {
            total: 1,
            per_page: 20,
            current_page: 1,
            last_page: 1,
            from: 1,
            to: 1,
          },
        },
      }),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    }
  },
  useContainerExtensionShipment: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
  }),
}))

function renderWorkspace() {
  return render(
    <MemoryRouter>
      <ContainerExtensionsWorkspacePage />
    </MemoryRouter>
  )
}

describe('container extensions workspace', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    seedAuthUser({
      roles: ['employee'],
      permissions: ['container-extensions.index', 'container-extensions.show'],
    })
  })

  it('renders backend urgent counters', () => {
    renderWorkspace()
    expect(screen.getByText('تحتاج إجراء')).toBeInTheDocument()
    expect(screen.getByText('حاويات متأخرة')).toBeInTheDocument()
    expect(screen.getByText('حاويات خلال آخر 3 أيام')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('shows overdue and last-3-days in the shipment table using nearest deadline', async () => {
    const user = userEvent.setup()
    renderWorkspace()
    expect(screen.getByText('كل الشحنات')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'المعاملة' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'رقم البوليصة' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'العميل' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'المعاملة / العميل' })).not.toBeInTheDocument()
    expect(screen.getAllByText('BL-900').length).toBeGreaterThan(0)
    expect(screen.queryByText('BL BL-900')).not.toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'موعد الرجوع' })).toBeInTheDocument()
    expect(screen.queryByText('أقرب موعد رجوع')).not.toBeInTheDocument()
    expect(screen.getAllByText('22 سبتمبر').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/خالد المندوب/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/1 متأخرة/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/2 خلال 3 أيام/).length).toBeGreaterThan(0)
    await user.click(screen.getByLabelText(/عرض معاملة TX-100/))
    expect(screen.getAllByText('MSCU1234567').length).toBeGreaterThan(0)
    expect(screen.queryByText('return_due_at')).not.toBeInTheDocument()
  })

  it('links the transaction number to shipment details', () => {
    renderWorkspace()
    expect(screen.getAllByRole('link', { name: 'TX-100' })[0]).toHaveAttribute(
      'href',
      '/container-extensions/shipments/11'
    )
  })

  it('shows a shipment details button and keeps the client separate from the transaction', () => {
    renderWorkspace()
    expect(screen.getAllByRole('link', { name: 'تفاصيل' })[0]).toHaveAttribute(
      'href',
      '/container-extensions/shipments/11'
    )
    expect(screen.getAllByText('شركة النور').length).toBeGreaterThan(0)
    expect(screen.queryByText(/TX-100.*شركة النور/)).not.toBeInTheDocument()
  })

  it('sends server-side search and filter params', async () => {
    const user = userEvent.setup()
    renderWorkspace()
    await user.type(screen.getByLabelText('بحث'), 'TX-100')
    await user.click(screen.getByLabelText('العاجل فقط'))
    await waitFor(() => {
      const calls = workspaceMock.mock.calls
      const last = calls[calls.length - 1]?.[0] as {
        search?: string
        urgent_only?: boolean
      }
      expect(last.urgent_only).toBe(true)
      expect(last.search).toBe('TX-100')
    })
  })

  it('hides the details action without show permission', () => {
    seedAuthUser({ roles: ['employee'], permissions: ['container-extensions.index'] })
    renderWorkspace()
    expect(screen.queryByRole('link', { name: 'تفاصيل' })).not.toBeInTheDocument()
  })
})

describe('container extensions access', () => {
  it('requires container-extensions.index for the workspace menu', () => {
    seedAuthUser({ roles: ['employee'], permissions: [] })
    const { hasPermission, hasAnyPermission } = useAuthStore.getState()
    const nav = getModuleNav('container-extensions')
    expect(
      filterNavItemsByPermission(nav?.items ?? [], hasPermission, hasAnyPermission).map((item) => item.path)
    ).toEqual([])

    seedAuthUser({ roles: ['employee'], permissions: ['container-extensions.index'] })
    const allowed = useAuthStore.getState()
    expect(
      filterNavItemsByPermission(
        getModuleNav('container-extensions')?.items ?? [],
        allowed.hasPermission,
        allowed.hasAnyPermission
      ).map((item) => item.path)
    ).toEqual(['/container-extensions'])
  })

  it('does not expose the workspace to client users', () => {
    seedAuthUser({ roles: ['client'], permissions: [] })
    const { hasAnyPermission } = useAuthStore.getState()
    const ids = filterDashboardModules(DASHBOARD_MODULES, { hasAnyPermission }).map((module) => module.id)
    expect(ids).not.toContain('container-extensions')
  })
})
