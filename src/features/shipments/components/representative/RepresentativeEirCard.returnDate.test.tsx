import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RepresentativeEirCard } from './RepresentativeEirCard'
import type { Shipment } from '../../types/shipment.type'

const saveDate = vi.fn()

vi.mock('../../hooks/useContainers', () => ({
  useContainers: () => ({ data: [] }),
}))

vi.mock('../../hooks/useContainerReturnEir', () => ({
  useContainerReturnEir: () => ({
    hasImage: false,
    imageUrl: null,
    imageName: null,
    attaching: false,
    loading: false,
    actionError: null,
    attachImage: vi.fn(),
    viewImage: vi.fn(),
  }),
}))

vi.mock('../../hooks/useFollowUp', () => ({
  useFollowUpDeliveryOrder: () => ({
    data: {
      id: 1,
      shipment_id: 25,
      status: 'linked',
      container_return_date: null,
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}))

vi.mock('../../hooks/useFollowUpMutations', async () => {
  const actual = await vi.importActual<typeof import('../../hooks/useFollowUpMutations')>(
    '../../hooks/useFollowUpMutations'
  )
  return {
    ...actual,
    useFollowUpUpdateDeliveryOrder: () => ({ mutate: vi.fn(), isPending: false }),
    useUpdateContainerReturnDate: () => ({ mutate: saveDate, isPending: false }),
  }
})

const shipment = {
  id: 25,
  transaction_number: 'CLC8011',
  current_stage: 'transport',
} as Shipment

describe('representative EIR return date', () => {
  it('shows موعد رجوع الحاوية next to the image upload before any image exists', () => {
    render(
      <RepresentativeEirCard
        shipment={shipment}
        canAttach
        canWriteDate
        linked
        stepState="current"
      />
    )

    expect(screen.getByLabelText('موعد رجوع الحاوية')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'حفظ التاريخ' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'إرفاق صورة' })).toBeInTheDocument()
  })

  it('saves automatically when a date is chosen', () => {
    render(
      <RepresentativeEirCard
        shipment={shipment}
        canAttach
        canWriteDate
        linked
        stepState="current"
      />
    )

    fireEvent.change(screen.getByLabelText('موعد رجوع الحاوية'), {
      target: { value: '2026-10-20' },
    })
    expect(saveDate).toHaveBeenCalledWith('2026-10-20', expect.any(Object))
  })
})
