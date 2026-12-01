/**
 * Move the item with `fromId` to sit where `toId` is now. Returns the same
 * array when nothing changes, so callers can skip a pointless save.
 */
export function moveById<T extends { id: number }>(items: T[], fromId: number, toId: number): T[] {
  if (fromId === toId) return items
  const from = items.findIndex((item) => item.id === fromId)
  const to = items.findIndex((item) => item.id === toId)
  if (from < 0 || to < 0) return items

  const next = items.slice()
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/** Move one place up (-1) or down (+1). Same array back at either end. */
export function moveByOffset<T extends { id: number }>(items: T[], id: number, offset: -1 | 1): T[] {
  const index = items.findIndex((item) => item.id === id)
  const target = items[index + offset]
  if (index < 0 || !target) return items
  return moveById(items, id, target.id)
}
