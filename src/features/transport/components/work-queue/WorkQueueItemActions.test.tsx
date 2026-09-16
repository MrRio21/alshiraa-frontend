import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { WorkQueueItemActions } from './WorkQueueItemActions'
import type { TransportOrder } from '../../types/transportOrder.type'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'

function renderActions(options?: {
  permissions?: string[]
  stage?: 'new' | 'order' | 'working' | 'completed'
  sea?: boolean
  order?: TransportOrder | null
}) {
  seedAuthUser({
    permissions: options?.permissions ?? [
      'transport-orders.show',
      'transport-orders.store',
      'transport-work-queue.mark-working',
    ],
  })
  const item: TransportWorkQueueItem = {
    shipment_id: 5,
    transport_status: 'working',
    cargo: {
      is_container_cargo: options?.sea !== false,
      containers_count: 2,
    },
    cargo_form: options?.sea === false ? 'bulk' : 'container',
    shipment_mode: options?.sea === false ? 'air' : 'sea',
    delivery: { delivery_city: { id: 1, name_ar: 'جدة' } },
    readiness: { has_storage_fees: false },
    was_transferred_with_override: false,
    override_missing_requirements: [],
  }
  const order =
    options?.order === null
      ? null
      : (options?.order ?? {
          id: 20,
          order_number: 'TO-20',
          status: 'in_progress',
          created_at: '',
          updated_at: '',
        })
  return render(
    <MemoryRouter>
      <WorkQueueItemActions
        item={item}
        activeOrder={order}
        isOrderLookupLoading={false}
        stage={options?.stage ?? 'working'}
        isStarting={false}
        onStartWorking={() => undefined}
      />
    </MemoryRouter>
  )
}

describe('WorkQueueItemActions', () => {
  it('sends container cargo to the workspace as متابعة النقل', () => {
    renderActions({ stage: 'working', sea: true })
    expect(screen.getByRole('link', { name: 'متابعة النقل' })).toHaveAttribute(
      'href',
      '/transport/orders/20/workspace'
    )
    expect(screen.queryByText('متابعة التشغيل')).not.toBeInTheDocument()
    expect(screen.queryByText('تشغيل الحاويات')).not.toBeInTheDocument()
  })

  it('keeps non-container cargo on the order details path', () => {
    renderActions({ stage: 'working', sea: false })
    expect(screen.getByRole('link', { name: 'فتح أمر النقل' })).toHaveAttribute(
      'href',
      '/transport/orders/20'
    )
  })

  it('hides operational edit actions for a read-only user', () => {
    renderActions({
      permissions: ['transport-work-queue.index'],
      stage: 'working',
      sea: true,
    })
    expect(screen.queryByText('متابعة النقل')).not.toBeInTheDocument()
    expect(screen.queryByText('بدء تشغيل النقل')).not.toBeInTheDocument()
    expect(screen.queryByText('بدء العمل')).not.toBeInTheDocument()
  })
})
