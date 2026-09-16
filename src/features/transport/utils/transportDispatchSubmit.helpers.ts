export type PriceThenMovementResult<TMovement> =
  | { status: 'success'; priceSaved: boolean; movement: TMovement }
  | { status: 'price_failed'; priceSaved: false; error: unknown }
  | { status: 'movement_failed'; priceSaved: boolean; error: unknown }

/**
 * Coordinates container price save then movement create.
 * Price is never rolled back if movement creation fails.
 */
export async function savePriceThenCreateMovement<TPrice, TMovement>(options: {
  shouldSavePrice: boolean
  savePrice: () => Promise<TPrice>
  createMovement: () => Promise<TMovement>
}): Promise<PriceThenMovementResult<TMovement>> {
  let priceSaved = false
  if (options.shouldSavePrice) {
    try {
      await options.savePrice()
      priceSaved = true
    } catch (error) {
      return { status: 'price_failed', priceSaved: false, error }
    }
  }

  try {
    const movement = await options.createMovement()
    return { status: 'success', priceSaved, movement }
  } catch (error) {
    return { status: 'movement_failed', priceSaved, error }
  }
}
