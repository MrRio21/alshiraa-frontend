import { describe, expect, it, vi } from 'vitest'
import { savePriceThenCreateMovement } from './transportDispatchSubmit.helpers'

describe('savePriceThenCreateMovement', () => {
  it('saves a changed price before creating the movement', async () => {
    const savePrice = vi.fn().mockResolvedValue({ customer_price: 1300 })
    const createMovement = vi.fn().mockResolvedValue({ id: 9 })
    const result = await savePriceThenCreateMovement({
      shouldSavePrice: true,
      savePrice,
      createMovement,
    })
    expect(savePrice).toHaveBeenCalledTimes(1)
    expect(createMovement).toHaveBeenCalledTimes(1)
    expect(savePrice.mock.invocationCallOrder[0]).toBeLessThan(
      createMovement.mock.invocationCallOrder[0]
    )
    expect(result).toEqual({ status: 'success', priceSaved: true, movement: { id: 9 } })
  })

  it('does not create a movement when price save fails', async () => {
    const savePrice = vi.fn().mockRejectedValue(new Error('price failed'))
    const createMovement = vi.fn()
    const result = await savePriceThenCreateMovement({
      shouldSavePrice: true,
      savePrice,
      createMovement,
    })
    expect(createMovement).not.toHaveBeenCalled()
    expect(result).toEqual({
      status: 'price_failed',
      priceSaved: false,
      error: expect.any(Error),
    })
  })

  it('creates a movement without saving when the price is unchanged', async () => {
    const savePrice = vi.fn()
    const createMovement = vi.fn().mockResolvedValue({ id: 11 })
    const result = await savePriceThenCreateMovement({
      shouldSavePrice: false,
      savePrice,
      createMovement,
    })
    expect(savePrice).not.toHaveBeenCalled()
    expect(result).toEqual({ status: 'success', priceSaved: false, movement: { id: 11 } })
  })

  it('keeps a saved price when movement creation fails', async () => {
    const savePrice = vi.fn().mockResolvedValue({ customer_price: 1300 })
    const createMovement = vi.fn().mockRejectedValue(new Error('movement failed'))
    const result = await savePriceThenCreateMovement({
      shouldSavePrice: true,
      savePrice,
      createMovement,
    })
    expect(savePrice).toHaveBeenCalledTimes(1)
    expect(result).toEqual({
      status: 'movement_failed',
      priceSaved: true,
      error: expect.any(Error),
    })
  })
})
