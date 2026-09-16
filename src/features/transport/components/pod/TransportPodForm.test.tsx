import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TransportPodForm } from './TransportPodForm'
import { PodReceiverSidebar } from './PodReceiverSidebar'
import type { TransportPod } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'

const pod: TransportPod = {
  id: 1,
  pod_number: 'POD-1',
  editable: true,
  pdf_generated: false,
  pdf_ready: false,
  status: 'draft',
  delivery_status: 'delivered',
  created_at: '',
  updated_at: '',
}

const trip: TransportTrip = {
  id: 14,
  trip_number: 'TRP-1',
  transport_order_id: 10,
  status: 'delivered',
  created_at: '',
  updated_at: '',
}

describe('Transport POD delivery form', () => {
  it('keeps receiver details optional and shows the full delivery status label', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <TransportPodForm pod={pod} formId="pod-test" onSubmit={onSubmit}>
        {(deliveryFields) => (
          <>
            {deliveryFields}
            <PodReceiverSidebar trip={trip} pod={pod} editable formId="pod-test" />
            <button type="submit">إثبات التسليم</button>
          </>
        )}
      </TransportPodForm>
    )

    const nameInput = screen.getByLabelText('اسم المستلم')
    expect(nameInput).toHaveAttribute('placeholder', 'اختياري')
    expect(nameInput.closest('div')?.textContent).not.toContain('*')
    expect(screen.queryByText(/receiver name/i)).not.toBeInTheDocument()

    const status = screen.getByLabelText('حالة التسليم') as HTMLSelectElement
    expect(status.value).toBe('delivered')
    expect(status).toHaveTextContent('تم التسليم بالكامل')
    expect(status).toHaveTextContent('تسليم جزئي')
    expect(status).toHaveTextContent('مرفوض')

    await user.click(screen.getByRole('button', { name: 'إثبات التسليم' }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ delivery_status: 'delivered' })
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('receiver_name')
  })
})
