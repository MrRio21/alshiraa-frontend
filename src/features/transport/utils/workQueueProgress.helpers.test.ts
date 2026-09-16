import { describe, expect, it } from 'vitest'
import type { TransportOrderContainer } from '../types/transportOrder.type'
import type { TransportWorkQueueItem } from '../types/transportWorkQueue.type'
import {
  formatWorkQueueDestinationView,
  formatWorkQueueProgressView,
  workQueueProgressCountsAreConsistent,
} from './workQueueProgress.helpers'
import { resolveWorkQueueStage } from '../components/work-queue/workQueuePresentation'

function makeItem(
  overrides: Partial<TransportWorkQueueItem> = {}
): TransportWorkQueueItem {
  return {
    shipment_id: 1,
    transport_status: 'working',
    cargo: { is_container_cargo: true, containers_count: 4 },
    delivery: {
      delivery_city: { id: 2, name_ar: 'جدة' },
    },
    readiness: { has_storage_fees: false },
    was_transferred_with_override: false,
    override_missing_requirements: [],
    ...overrides,
  }
}

function makeContainer(
  id: number,
  cityId: number,
  nameAr: string
): TransportOrderContainer {
  return {
    id,
    transport_order_id: 10,
    shipment_container_id: id + 10,
    created_at: '',
    updated_at: '',
    delivery: {
      city_id: cityId,
      city: { id: cityId, name_ar: nameAr },
      uses_order_defaults: false,
    },
  }
}

describe('work queue mixed container progress', () => {
  it('shows mixed container states including AT_YARD without treating them as delivered', () => {
    const view = formatWorkQueueProgressView({
      total_containers: 4,
      unplanned_containers: 0,
      planned_containers: 0,
      assigned_containers: 0,
      moving_containers: 1,
      at_yard_containers: 1,
      delivered_containers: 2,
      completed_containers: 0,
      progress_percentage: 50,
    })
    expect(view.total).toBe(4)
    expect(view.mixed).toBe(true)
    expect(view.compactText).toContain('حاويات')
    expect(view.compactText).toContain('2 تم التسليم')
    expect(view.compactText).toContain('1 في الساحة')
    expect(view.compactText).toContain('1 في الطريق')
    expect(view.lines.find((row) => row.key === 'at_yard')?.count).toBe(1)
    expect(view.lines.find((row) => row.key === 'delivered')?.count).toBe(2)
    expect(view.lines.find((row) => row.key === 'at_yard')?.count).not.toBe(
      view.lines.find((row) => row.key === 'delivered')?.count
    )
  })

  it('keeps 3 delivered + 1 at yard operational at order level', () => {
    expect(
      workQueueProgressCountsAreConsistent({
        total_containers: 4,
        unplanned_containers: 0,
        planned_containers: 0,
        assigned_containers: 0,
        moving_containers: 0,
        at_yard_containers: 1,
        delivered_containers: 3,
        completed_containers: 0,
        progress_percentage: 75,
      })
    ).toBe(true)
    expect(resolveWorkQueueStage({ id: 1, order_number: 'TO-1', status: 'in_progress', created_at: '', updated_at: '' })).toBe(
      'working'
    )
    expect(resolveWorkQueueStage({ id: 1, order_number: 'TO-1', status: 'completed', created_at: '', updated_at: '' })).toBe(
      'completed'
    )
  })

  it('does not imply every container shares one destination when overrides differ', () => {
    const view = formatWorkQueueDestinationView(makeItem().delivery.delivery_city, [
      makeContainer(1, 2, 'جدة'),
      makeContainer(2, 9, 'الرياض'),
      makeContainer(3, 4, 'مكة'),
    ])
    expect(view.mixed).toBe(true)
    expect(view.label).toBe('وجهات متعددة')
    expect(view.detail).toContain('جدة')
    expect(view.detail).toContain('الرياض')
  })

  it('shows the shared destination when every container matches', () => {
    const view = formatWorkQueueDestinationView(makeItem().delivery.delivery_city, [
      makeContainer(1, 2, 'جدة'),
      makeContainer(2, 2, 'جدة'),
    ])
    expect(view.mixed).toBe(false)
    expect(view.label).toBe('جدة')
  })

  it('falls back to the shipment destination when container cities are unknown', () => {
    const view = formatWorkQueueDestinationView(makeItem().delivery.delivery_city, [])
    expect(view.mixed).toBe(false)
    expect(view.label).toBe('جدة')
  })
})
