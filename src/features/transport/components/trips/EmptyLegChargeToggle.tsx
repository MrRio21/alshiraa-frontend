import { Loader2 } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { useUpdateTransportTrip } from '../../hooks/useTransportTrips'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

/**
 * Empty leg billed to the client as an extra charge (or included in the
 * transport price). Accounts read the flag; it may change after the trip ends.
 */
export function EmptyLegChargeToggle({ trip }: { trip: TransportTrip }) {
  const canUpdate = useAuthStore((state) => state.hasPermission(TRANSPORT_TRIP_PERMISSIONS.update))
  const { mutate, isPending } = useUpdateTransportTrip()
  const charged = Boolean(trip.charge_to_client)

  if (!canUpdate) {
    return <span>{charged ? t('تُحتسب على العميل') : t('ضمن سعر النقل')}</span>
  }

  return (
    <label className="inline-flex cursor-pointer items-center gap-2 font-semibold">
      {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" /> : null}
      <Checkbox
        checked={charged}
        disabled={isPending}
        onChange={(event) => mutate({ id: trip.id, data: { charge_to_client: event.target.checked } })}
      />
      {t('تُحتسب على العميل كرسوم إضافية')}
    </label>
  )
}
