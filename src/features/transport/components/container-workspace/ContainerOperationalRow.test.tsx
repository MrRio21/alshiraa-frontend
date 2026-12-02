import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { ContainerOperationalRow } from './ContainerOperationalRow'
import type { ContainerWorkspaceRow } from '../../utils/containerWorkspace.helpers'
import type { TransportOrderContainer } from '../../types/transportOrder.type'
import type { TransportPod } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'

function renderRow(options?: {
  canUpdate?: boolean
  canSetPrice?: boolean
  orderStatus?: string
  container?: Partial<TransportOrderContainer>
  progressStatus?: string
  listTrip?: TransportTrip | null
  trip?: ContainerWorkspaceRow['trip']
  podFinalized?: boolean
  emptyState?: string
}) {
  const canUpdate = options?.canUpdate ?? true
  const canSetPrice = options?.canSetPrice ?? canUpdate
  const permissions = ['transport-order-containers.index']
  if (canUpdate) {
    permissions.push(
      'transport-order-containers.update',
      'transport-trips.store',
      'transport-trips.index',
      'transport-trips.transition',
      'transport-pod.show',
      'transport-pod.update'
    )
  }
  if (canSetPrice && !canUpdate) {
    permissions.push('transport-order-containers.price', 'transport-trips.store')
  }
  seedAuthUser({
    roles: ['transport'],
    permissions,
  })

  const container: TransportOrderContainer = {
    id: 1,
    transport_order_id: 10,
    shipment_container_id: 11,
    container_number: 'ABCU1111111',
    customer_price: null,
    pickup: { city_id: 1, uses_order_defaults: true },
    delivery: {
      city_id: 2,
      city: { id: 2, name_ar: 'جدة' },
      uses_order_defaults: true,
    },
    receiver_name: 'Ali',
    receiver_phone: '0500000000',
    uses_order_receiver_defaults: true,
    operational_status: options?.progressStatus ?? 'unplanned',
    created_at: '',
    updated_at: '',
    ...options?.container,
  }

  const row: ContainerWorkspaceRow = {
    id: 1,
    shipment_container_id: 11,
    container,
    container_number: 'ABCU1111111',
    container_size: '40HC',
    container_type: 'dry',
    customer_price: container.customer_price ?? null,
    progressStatus: options?.progressStatus ?? 'unplanned',
    progress: options?.emptyState
      ? ({ empty_return: { state: options.emptyState } } as ContainerWorkspaceRow['progress'])
      : null,
    trip: options?.trip ?? null,
    listTrip: options?.listTrip ?? null,
  }

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ContainerOperationalRow
          orderId={10}
          orderStatus={options?.orderStatus}
          row={row}
          pod={
            options?.podFinalized
              ? {
                  id: 1,
                  transport_trip_id: options?.listTrip?.id ?? 1,
                  transport_order_id: 10,
                  status: 'finalized',
                  finalized: true,
                  created_at: '',
                  updated_at: '',
                } as TransportPod
              : null
          }
          canUpdateContainer={canUpdate}
          onAssign={() => undefined}
          onOpenPod={() => undefined}
          onEditPlanning={() => undefined}
        />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('ContainerOperationalRow edit controls', () => {
  it('hides planning actions for read-only users and shows no price', () => {
    renderRow({ canUpdate: false })
    expect(screen.queryByText('تعديل بيانات الحاوية')).not.toBeInTheDocument()
    expect(screen.queryByText('سعر النقل')).not.toBeInTheDocument()
    expect(screen.queryByText('السعر غير محدد')).not.toBeInTheDocument()
    expect(screen.queryByTestId('container-dispatch-action')).not.toBeInTheDocument()
  })

  it('shows planning actions when the user can update containers', () => {
    renderRow({ canUpdate: true })
    expect(screen.getByText('تعديل بيانات الحاوية')).toBeInTheDocument()
  })

  it('never shows a price editor, even with the container price permission', () => {
    renderRow({
      canUpdate: false,
      canSetPrice: true,
      container: { customer_price: 1200 },
    })
    expect(screen.queryByTestId('container-edit-price')).not.toBeInTheDocument()
    expect(screen.queryByText('تعديل السعر')).not.toBeInTheDocument()
  })

  it('lets a container with no price open the preparation page', () => {
    renderRow({ canUpdate: true, container: { customer_price: null } })
    expect(screen.getByTestId('container-dispatch-action')).toHaveTextContent('تجهيز النقل')
    expect(screen.getByTestId('container-dispatch-action')).toHaveAttribute(
      'href',
      '/transport/orders/10/containers/1/dispatch'
    )
  })

  it('lets a ready container open movement dispatch', () => {
    renderRow({ canUpdate: true, container: { customer_price: 1200 } })
    expect(screen.getByTestId('container-dispatch-action')).toHaveTextContent('تجهيز النقل')
  })

  it('keeps AT_YARD containers in the workspace and offers the next movement', () => {
    renderRow({
      canUpdate: true,
      container: { customer_price: 1200 },
      progressStatus: 'at_yard',
      listTrip: {
        id: 50,
        trip_number: 'TRP-1',
        transport_order_id: 10,
        status: 'completed',
        destination_type: 'company_yard',
        company_yard: { id: 1, name: 'XYZ' },
        created_at: '',
        updated_at: '',
      },
      trip: {
        trip_id: 50,
        trip_number: 'TRP-1',
        trip_status: 'completed',
      },
    })
    expect(screen.getByText('في الساحة')).toBeInTheDocument()
    expect(screen.getByTestId('container-dispatch-action')).toHaveTextContent('متابعة النقل')
    expect(screen.getByTestId('current-movement-summary').textContent).toContain('في الساحة')
  })

  it('summarizes an external movement by carrier, not missing fleet', () => {
    renderRow({
      canUpdate: true,
      container: { customer_price: 1600 },
      progressStatus: 'planned',
      listTrip: {
        id: 51,
        trip_number: 'TRP-2',
        transport_order_id: 10,
        status: 'planned',
        execution_mode: 'external',
        execution_type: 'external_carrier',
        carrier_id: 3,
        carrier: { id: 3, name: 'ABC Transport' },
        is_assigned: true,
        created_at: '',
        updated_at: '',
      },
      trip: {
        trip_id: 51,
        trip_number: 'TRP-2',
        trip_status: 'planned',
      },
    })
    expect(screen.getByTestId('current-movement-summary')).toHaveTextContent('ABC Transport')
    expect(screen.queryByText('لم يتم تعيين سائق أو مركبة')).not.toBeInTheDocument()
  })
})

describe('ContainerOperationalRow primary next action', () => {
  it('directs missing destination planning to استكمال البيانات', () => {
    renderRow({
      canUpdate: true,
      container: {
        customer_price: 1200,
        delivery: { city_id: null, uses_order_defaults: true },
      },
    })
    expect(screen.queryByTestId('container-dispatch-action')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'استكمال البيانات' })).toBeInTheDocument()
  })

  it('keeps AT_YARD without a final customer POD action', () => {
    renderRow({
      canUpdate: true,
      container: { customer_price: 1200 },
      progressStatus: 'at_yard',
      listTrip: {
        id: 50,
        trip_number: 'TRP-1',
        transport_order_id: 10,
        status: 'completed',
        destination_type: 'company_yard',
        created_at: '',
        updated_at: '',
      },
      trip: { trip_id: 50, trip_number: 'TRP-1', trip_status: 'completed' },
    })
    expect(screen.queryByText('إثبات التسليم')).not.toBeInTheDocument()
    expect(screen.queryByText('تم التسليم للعميل')).not.toBeInTheDocument()
    expect(screen.getByTestId('container-dispatch-action')).toHaveTextContent('متابعة النقل')
  })

  it('uses customer arrival wording while in transit to the customer', () => {
    renderRow({
      canUpdate: true,
      container: { customer_price: 1200 },
      progressStatus: 'moving',
      listTrip: {
        id: 60,
        trip_number: 'TRP-C',
        transport_order_id: 10,
        status: 'in_transit',
        destination_type: 'customer',
        driver_id: 1,
        vehicle_id: 2,
        is_assigned: true,
        created_at: '',
        updated_at: '',
      },
      trip: { trip_id: 60, trip_number: 'TRP-C', trip_status: 'in_transit' },
    })
    expect(screen.getByTestId('container-primary-action')).toHaveTextContent('تأكيد الوصول للعميل')
  })

  it('uses yard arrival wording while in transit to a yard', () => {
    renderRow({
      canUpdate: true,
      container: { customer_price: 1200 },
      progressStatus: 'moving',
      listTrip: {
        id: 61,
        trip_number: 'TRP-Y',
        transport_order_id: 10,
        status: 'in_transit',
        destination_type: 'external_yard',
        carrier_id: 3,
        execution_mode: 'external',
        is_assigned: true,
        created_at: '',
        updated_at: '',
      },
      trip: { trip_id: 61, trip_number: 'TRP-Y', trip_status: 'in_transit' },
    })
    expect(screen.getByTestId('container-primary-action')).toHaveTextContent('تأكيد الوصول للساحة')
  })

  it('offers customer POD after delivery and hides it after a completed yard leg', () => {
    renderRow({
      canUpdate: true,
      container: { customer_price: 1200 },
      progressStatus: 'delivered',
      listTrip: {
        id: 70,
        trip_number: 'TRP-D',
        transport_order_id: 10,
        status: 'delivered',
        destination_type: 'customer',
        created_at: '',
        updated_at: '',
      },
      trip: { trip_id: 70, trip_number: 'TRP-D', trip_status: 'delivered' },
    })
    expect(screen.getByTestId('container-pod-action')).toHaveTextContent('إثبات التسليم')
  })

  it('offers إرجاع الفارغ beside the POD until the POD is attached', () => {
    const delivered = {
      canUpdate: true,
      progressStatus: 'delivered',
      emptyState: 'pending',
      listTrip: {
        id: 70,
        trip_number: 'TRP-D',
        transport_order_id: 10,
        status: 'delivered',
        destination_type: 'customer',
        created_at: '',
        updated_at: '',
      } as TransportTrip,
      trip: { trip_id: 70, trip_number: 'TRP-D', trip_status: 'delivered' },
    }
    const { unmount } = renderRow(delivered)
    expect(screen.getByTestId('container-pod-action')).toBeInTheDocument()
    expect(screen.getByTestId('container-empty-return-action')).toHaveTextContent('إرجاع الفارغ')
    unmount()

    renderRow({ ...delivered, podFinalized: true })
    expect(screen.queryByTestId('container-empty-return-action')).not.toBeInTheDocument()
  })

  it('shows no operational action on a completed customer delivery', () => {
    renderRow({
      canUpdate: true,
      orderStatus: 'completed',
      container: { customer_price: 1200 },
      progressStatus: 'completed',
      podFinalized: true,
      listTrip: {
        id: 80,
        trip_number: 'TRP-DONE',
        transport_order_id: 10,
        status: 'completed',
        destination_type: 'customer',
        created_at: '',
        updated_at: '',
      },
      trip: { trip_id: 80, trip_number: 'TRP-DONE', trip_status: 'completed' },
    })
    expect(screen.queryByTestId('container-dispatch-action')).not.toBeInTheDocument()
    expect(screen.queryByTestId('container-primary-action')).not.toBeInTheDocument()
    expect(screen.queryByTestId('container-pod-action')).not.toBeInTheDocument()
  })

  it('keeps 3 delivered + 1 at yard operational', () => {
    renderRow({
      canUpdate: true,
      orderStatus: 'in_progress',
      container: { customer_price: 1200 },
      progressStatus: 'at_yard',
      listTrip: {
        id: 81,
        trip_number: 'TRP-YARD',
        transport_order_id: 10,
        status: 'completed',
        destination_type: 'company_yard',
        created_at: '',
        updated_at: '',
      },
      trip: { trip_id: 81, trip_number: 'TRP-YARD', trip_status: 'completed' },
    })
    expect(screen.getByTestId('container-dispatch-action')).toBeInTheDocument()
    expect(screen.queryByText('تم التسليم للعميل')).not.toBeInTheDocument()
  })
})
