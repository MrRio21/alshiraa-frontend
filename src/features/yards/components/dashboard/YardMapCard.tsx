import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutGrid, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { YardOccupancy } from '../../hooks/useYardsOccupancy'
import type { YardSlot } from '../../types/yardSlot.type'

const SLOT_COLOR: Record<YardSlot['status'], string> = {
  0: 'bg-emerald-400 hover:bg-emerald-500',
  1: 'bg-red-400 hover:bg-red-500',
  2: 'bg-amber-400 hover:bg-amber-500',
  3: 'bg-slate-300 hover:bg-slate-400',
}

function groupByZone(slots: YardSlot[]) {
  const map = new Map<string, YardSlot[]>()
  for (const slot of slots) {
    const zone = slot.zone || 'بدون منطقة'
    const list = map.get(zone)
    if (list) list.push(slot)
    else map.set(zone, [slot])
  }
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
}

export function YardMapCard({
  occupancy,
  isLoading,
}: {
  occupancy: YardOccupancy[]
  isLoading: boolean
}) {
  const navigate = useNavigate()

  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">خريطة الساحة</h2>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" /> فارغ
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-red-400" /> مشغول
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> محجوز
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-300" /> مغلق
          </span>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        ) : occupancy.length === 0 ? (
          <p className="text-center text-slate-400 py-10">لا توجد ساحات بعد</p>
        ) : (
          occupancy.map(({ yard, slots, emptyCount, totalCount }) => (
            <YardZoneBlock
              key={yard.id}
              yardName={yard.name_ar}
              slots={slots}
              occupiedCount={totalCount - emptyCount}
              totalCount={totalCount}
              onSlotClick={(slot) => {
                if (slot.status === 1 && slot.active_entry_id) {
                  navigate(`/yard-entries/${slot.active_entry_id}`)
                }
              }}
            />
          ))
        )}
      </div>
    </div>
  )
}

function YardZoneBlock({
  yardName,
  slots,
  occupiedCount,
  totalCount,
  onSlotClick,
}: {
  yardName: string
  slots: YardSlot[]
  occupiedCount: number
  totalCount: number
  onSlotClick: (slot: YardSlot) => void
}) {
  const zoneGroups = useMemo(() => groupByZone(slots), [slots])

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-slate-700">{yardName}</h3>
        <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
          {occupiedCount}/{totalCount} مشغول
        </span>
      </div>

      {totalCount === 0 ? (
        <p className="text-sm text-slate-400">لا توجد مواقع في هذه الساحة</p>
      ) : (
        <div className="space-y-3">
          {zoneGroups.map(([zoneName, zoneSlots]) => {
            const zoneOccupied = zoneSlots.filter((s) => s.status === 1).length
            return (
              <div key={zoneName}>
                <div className="text-xs text-slate-500 mb-1.5">
                  المنطقة {zoneName} — {zoneOccupied}/{zoneSlots.length} مشغول
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {zoneSlots.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      title={`${slot.slot_number}${slot.zone ? ` — ${slot.zone}` : ''}`}
                      onClick={() => onSlotClick(slot)}
                      className={cn(
                        'w-7 h-7 rounded-md transition-colors',
                        SLOT_COLOR[slot.status],
                        slot.status === 1 ? 'cursor-pointer' : 'cursor-default'
                      )}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
