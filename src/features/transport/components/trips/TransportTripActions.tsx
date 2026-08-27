import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { canCancelTrip } from '../../utils/transportTrip.helpers'
import { CancelTransportTripDialog } from './CancelTransportTripDialog'
import type { TransportTrip } from '../../types/transportTrip.type'

interface TransportTripActionsProps {
  trip: TransportTrip
}

export function TransportTripActions({ trip }: TransportTripActionsProps) {
  const [cancelOpen, setCancelOpen] = useState(false)
  const showCancel = canCancelTrip(trip)

  if (!showCancel) return null

  return (
    <div className="flex flex-wrap gap-2">
      <Can permission={TRANSPORT_TRIP_PERMISSIONS.cancel}>
        <Button type="button" variant="outline" onClick={() => setCancelOpen(true)}>
          إلغاء الرحلة
        </Button>
      </Can>
      <CancelTransportTripDialog trip={trip} open={cancelOpen} onOpenChange={setCancelOpen} />
    </div>
  )
}
