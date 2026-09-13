import { LayoutGrid, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { YardOccupancy } from '../../hooks/useYardsOccupancy'
import type { YardSlot, YardSlotStatus } from '../../types/yardSlot.type'
import { t } from '@/i18n/t'

const SLOT_COLOR: Record<YardSlotStatus, string> = {
  available: 'bg-emerald-400 hover:bg-emerald-500',
  occupied: 'bg-red-400 hover:bg-red-500',
  reserved: 'bg-amber-400 hover:bg-amber-500',
  maintenance: 'bg-orange-400 hover:bg-orange-500',
  inactive: 'bg-slate-300 hover:bg-slate-400',
}

export function YardMapCard({
  occupancy,
  isLoading,
}: {
  occupancy: YardOccupancy[]
  isLoading: boolean
}) {
  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-4 py-4 sm:px-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <LayoutGrid className="h-5 w-5 shrink-0 text-navy-700" />
          <h2 className="font-semibold text-slate-800">{t('خريطة الساحة')}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />  {t('متاح')}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-red-400" />  {t('مشغول')}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />  {t('محجوز')}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-300" />  {t('غير نشط')}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        ) : occupancy.length === 0 ? (
          <p className="text-center text-slate-400 py-10">{t('لا توجد ساحات بعد')}</p>
        ) : (
          occupancy.map(({ yard, slots, occupiedCount, totalCount }) => (
            <YardSlotBlock
              key={yard.id}
              yardName={yard.name_ar}
              slots={slots}
              occupiedCount={occupiedCount}
              totalCount={totalCount}
            />
          ))
        )}
      </div>
    </div>
  )
}

function YardSlotBlock({
  yardName,
  slots,
  occupiedCount,
  totalCount,
}: {
  yardName: string
  slots: YardSlot[]
  occupiedCount: number
  totalCount: number
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-semibold text-slate-700">{yardName}</h3>
        <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
          {occupiedCount}/{totalCount}  {t('مشغول')}
        </span>
      </div>

      {totalCount === 0 ? (
        <p className="text-sm text-slate-400">{t('لا توجد مواقع في هذه الساحة')}</p>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <div className="flex min-w-min flex-wrap gap-1.5">
            {slots.map((slot) => (
              <span
                key={slot.id}
                title={slot.slot_code}
                className={cn(
                  'h-7 w-7 shrink-0 rounded-md transition-colors',
                  SLOT_COLOR[slot.status]
                )}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
