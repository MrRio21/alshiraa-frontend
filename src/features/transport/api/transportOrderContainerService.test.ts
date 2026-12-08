import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axiosInstance } from '@/lib/axios'
import { transportOrderContainerService } from './transportOrderContainerService'

describe('transportOrderContainerService', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('updates planning on the container endpoint', async () => {
    vi.spyOn(axiosInstance, 'patch').mockResolvedValue({ data: { id: 1 } } as never)
    await transportOrderContainerService.updatePlanning(10, 4, { delivery_place_id: 9 })
    expect(axiosInstance.patch).toHaveBeenCalledWith('/transport-orders/10/containers/4', {
      delivery_place_id: 9,
    })
  })

  it('updates customer price on the dedicated price endpoint', async () => {
    vi.spyOn(axiosInstance, 'patch').mockResolvedValue({ data: { id: 1 } } as never)
    await transportOrderContainerService.updatePrice(10, 4, { customer_price: 1200 })
    expect(axiosInstance.patch).toHaveBeenCalledWith('/transport-orders/10/containers/4/price', {
      customer_price: 1200,
    })
  })

  it('lists and creates container movements on the dedicated endpoints', async () => {
    vi.spyOn(axiosInstance, 'get').mockResolvedValue({ data: [] } as never)
    vi.spyOn(axiosInstance, 'post').mockResolvedValue({ data: { id: 9 } } as never)
    await transportOrderContainerService.getMovements(10, 4)
    expect(axiosInstance.get).toHaveBeenCalledWith('/transport-orders/10/containers/4/movements')
    await transportOrderContainerService.createMovement(10, 4, {
      execution_type: 'internal',
      destination_type: 'customer',
      driver_id: 1,
      vehicle_id: 2,
    })
    expect(axiosInstance.post).toHaveBeenCalledWith('/transport-orders/10/containers/4/movements', {
      execution_type: 'internal',
      destination_type: 'customer',
      driver_id: 1,
      vehicle_id: 2,
    })
  })
})
