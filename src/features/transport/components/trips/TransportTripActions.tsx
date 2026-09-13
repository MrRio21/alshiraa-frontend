import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { canCancelTrip } from '../../utils/transportTrip.helpers'
import { CancelTransportTripDialog } from './CancelTransportTripDialog'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface TransportTripActionsProps {
  trip: TransportTrip
}

export function TransportTripActions({ trip }: TransportTripActionsProps) {
  const [cancelOpen, setCancelOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const showCancel = canCancelTrip(trip)

  useEffect(() => {
    if (!menuOpen) return
    const onDoc = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  if (!showCancel) return null

  return (
    <div className="relative" ref={menuRef}>
      <Can permission={TRANSPORT_TRIP_PERMISSIONS.cancel}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-slate-500 hover:text-slate-800"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label={t('إجراءات إضافية')}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </Can>

      {menuOpen && (
        <div
          role="menu"
          className="absolute end-0 top-full z-20 mt-1 min-w-[10.5rem] rounded-md border border-slate-200 bg-white py-1 shadow-sm"
        >
          <Can permission={TRANSPORT_TRIP_PERMISSIONS.cancel}>
            <button
              type="button"
              role="menuitem"
              className="flex w-full px-3 py-1.5 text-start text-sm text-red-700 hover:bg-red-50"
              onClick={() => {
                setMenuOpen(false)
                setCancelOpen(true)
              }}
            >
              
              {t('إلغاء الرحلة')}
            </button>
          </Can>
        </div>
      )}

      <CancelTransportTripDialog trip={trip} open={cancelOpen} onOpenChange={setCancelOpen} />
    </div>
  )
}
