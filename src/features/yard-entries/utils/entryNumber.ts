/**
 * The number an entry will get, as the server makes it (YardEntryNumbers): the
 * place, then the day and its counter. `offset` counts on from `next` for the
 * rows of a batch: 26122609 + 1 = 26122610.
 */
export function previewEntryNumber(next: string, placeLabel?: string, offset = 0): string {
  const daily = next.slice(0, 6) + String(Number(next.slice(6)) + offset).padStart(2, '0')
  return placeLabel ? `${placeLabel}-${daily}` : daily
}
