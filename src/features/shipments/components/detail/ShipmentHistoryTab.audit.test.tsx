import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import type { Shipment } from '../../types/shipment.type'

vi.mock('../workflow/ShipmentAssignmentSection', () => ({
  ShipmentAssignmentSection: () => null,
}))
vi.mock('../workflow/ShipmentStageSection', () => ({
  ShipmentStageSection: () => null,
}))
vi.mock('../workflow/ShipmentUpdatesTab', () => ({
  ShipmentUpdatesTab: () => null,
}))
vi.mock('../activity/ShipmentActivityTimeline', () => ({
  ShipmentActivityTimeline: () => <div>سجل الشحنة التشغيلي</div>,
}))
vi.mock('@/features/management/components/audit/ShipmentManagementAudit', () => ({
  ShipmentManagementAudit: () => <div>أحداث سجل الإدارة</div>,
}))

import { ShipmentHistoryTab } from './ShipmentHistoryTab'

const shipment = {
  id: 123,
  current_stage: 'follow_up',
} as Shipment

describe('ShipmentHistoryTab management audit', () => {
  beforeEach(() => {
    seedAuthUser({
      roles: ['manager'],
      permissions: ['shipments.show', 'management-audit.view'],
    })
  })

  it('keeps operational history and adds the management audit section', () => {
    render(
      <MemoryRouter>
        <ShipmentHistoryTab shipment={shipment} />
      </MemoryRouter>
    )
    expect(screen.getByText('سجل النشاط')).toBeInTheDocument()
    expect(screen.getByText('سجل الشحنة التشغيلي')).toBeInTheDocument()
    expect(screen.getAllByText('سجل الإدارة').length).toBeGreaterThan(0)
  })

  it('hides management audit without management-audit.view', () => {
    seedAuthUser({
      roles: ['viewer'],
      permissions: ['shipments.show'],
    })
    render(
      <MemoryRouter>
        <ShipmentHistoryTab shipment={shipment} />
      </MemoryRouter>
    )
    expect(screen.getByText('سجل الشحنة التشغيلي')).toBeInTheDocument()
    expect(screen.queryByText('سجل الإدارة')).not.toBeInTheDocument()
  })
})
