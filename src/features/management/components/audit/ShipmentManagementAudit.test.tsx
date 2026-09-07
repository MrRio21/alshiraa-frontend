import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { MANAGEMENT_PERMISSIONS, shipmentAuditLogFixture } from '../../test/fixtures'

const auditState = vi.hoisted(() => ({
  data: { items: [] as unknown[], pagination: { total: 0, per_page: 8, current_page: 1, last_page: 1, from: null, to: null } },
  isLoading: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

vi.mock('../../hooks/useManagementAuditLogs', () => ({
  useManagementAuditLogs: () => auditState,
}))

import { ShipmentManagementAudit } from './ShipmentManagementAudit'

describe('ShipmentManagementAudit', () => {
  beforeEach(() => {
    auditState.data.items = [shipmentAuditLogFixture]
    auditState.isLoading = false
    auditState.isError = false
  })

  it('shows management audit events for users with permission', () => {
    seedAuthUser({ roles: ['manager'], permissions: [...MANAGEMENT_PERMISSIONS] })
    render(
      <MemoryRouter>
        <ShipmentManagementAudit shipmentId={123} />
      </MemoryRouter>
    )
    expect(screen.getByText('سجل الإدارة')).toBeInTheDocument()
    expect(screen.getByText('حذف شحنة')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'عرض في سجل النشاط' })).toHaveAttribute(
      'href',
      '/management/audit?shipment_id=123'
    )
  })

  it('hides the section when the user lacks management-audit.view', () => {
    seedAuthUser({
      roles: ['viewer'],
      permissions: ['shipments.show', 'shipments.index'],
    })
    render(
      <MemoryRouter>
        <ShipmentManagementAudit shipmentId={123} />
      </MemoryRouter>
    )
    expect(screen.queryByText('سجل الإدارة')).not.toBeInTheDocument()
    expect(screen.queryByText('حذف شحنة')).not.toBeInTheDocument()
  })
})
