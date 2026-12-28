import { useYardSlot } from '../../hooks/useYardSlots'
import { YardSlotModal } from '../YardSlotModal'

/** The map carries only what it draws; the form needs the full slot. */
export function SlotEditor({ yardId, slotId, onClose }: { yardId: number; slotId: number; onClose: () => void }) {
  const { data: slot } = useYardSlot(yardId, slotId)

  return slot ? <YardSlotModal yardId={yardId} slot={slot} mode="edit" onClose={onClose} /> : null
}
