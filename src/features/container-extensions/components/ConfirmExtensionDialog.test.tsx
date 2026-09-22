import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmExtensionDialog } from './ConfirmExtensionDialog'
import { extensionRequest } from '../test/fixtures'

vi.mock('../hooks/useContainerExtensions', () => ({
  useConfirmExtension: () => ({ mutate: vi.fn(), isPending: false }),
}))

describe('agent confirmation form', () => {
  it('shows only pending containers from this request', () => {
    render(
      <ConfirmExtensionDialog
        open
        onOpenChange={() => undefined}
        shipmentId={11}
        request={extensionRequest({
          status: 'requested',
          containers: [
            {
              id: 41,
              shipment_container_id: 21,
              container_number: 'MSCU-PENDING',
              item_status: 'pending',
              return_due_date: '2026-09-22',
            },
            {
              id: 42,
              shipment_container_id: 22,
              container_number: 'MSCU-CONFIRMED',
              item_status: 'confirmed',
              confirmed_until: '2026-10-15',
              confirmation_id: 71,
            },
          ],
        })}
      />
    )

    expect(screen.getByText('MSCU-PENDING')).toBeInTheDocument()
    expect(screen.queryByText('MSCU-CONFIRMED')).not.toBeInTheDocument()
    expect(screen.getByText('الحاويات التي شملها التأكيد')).toBeInTheDocument()
  })
})
