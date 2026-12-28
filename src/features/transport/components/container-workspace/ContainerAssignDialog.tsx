import { DateInput } from '@/components/ui/date-input'
import { useCallback, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { TransportTripFleetAssignment } from '../trips/TransportTripFleetAssignment'
import {
  useAssignTransportTrip,
  useAttachTransportTripContainers,
  useCreateTransportTrip,
} from '../../hooks/useTransportTrips'
import { fromDatetimeLocalValue } from '../../utils/transportOrder.helpers'
import { extractAssignmentFormError } from '../../utils/transportTrip.helpers'
import { containerNumberLabel } from '../../utils/containerWorkspace.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface ContainerAssignDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orderId: number
  shipmentContainerId: number
  containerNumber?: string | null
  trip?: TransportTrip | null
}

export function ContainerAssignDialog({
  open,
  onOpenChange,
  orderId,
  shipmentContainerId,
  containerNumber,
  trip = null,
}: ContainerAssignDialogProps) {
  const isUpdate = Boolean(trip)
  const [driverId, setDriverId] = useState<number | null>(trip?.driver_id ?? trip?.driver?.id ?? null)
  const [vehicleId, setVehicleId] = useState<number | null>(
    trip?.vehicle_id ?? trip?.vehicle?.id ?? null
  )
  const [plannedStart, setPlannedStart] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate: createTrip, isPending: isCreating } = useCreateTransportTrip()
  const { mutate: assignTrip, isPending: isAssigning } = useAssignTransportTrip()
  const { mutate: attachContainer, isPending: isAttaching } = useAttachTransportTripContainers()
  const busy = isCreating || isAssigning || isAttaching
  const titleNumber = containerNumberLabel({
    container_number: containerNumber,
    shipment_container_id: shipmentContainerId,
  })

  const handleDriverChange = useCallback((id: number | null) => {
    setDriverId(id)
  }, [])

  const handleVehicleChange = useCallback((id: number | null) => {
    setVehicleId(id)
  }, [])

  const attachIfMissing = (created: TransportTrip, onDone: () => void) => {
    const count = created.containers_count ?? created.containers?.length
    if (count == null || count > 0) {
      onDone()
      return
    }
    attachContainer(
      {
        tripId: created.id,
        orderId,
        data: { shipment_container_id: shipmentContainerId },
      },
      {
        onSuccess: onDone,
        onError: (error) => {
          setFormError(getErrorMessage(error, t('تم التعيين لكن فشل ربط الحاوية')))
        },
      }
    )
  }

  const handleSubmit = () => {
    setFormError(null)
    if (!driverId || !vehicleId) {
      setFormError(t('اختر السائق والمركبة قبل حفظ التعيين'))
      return
    }

    if (isUpdate && trip) {
      assignTrip(
        {
          id: trip.id,
          data: { driver_id: driverId, vehicle_id: vehicleId },
        },
        {
          onSuccess: () => onOpenChange(false),
          onError: (error) => {
            setFormError(extractAssignmentFormError(error) ?? getErrorMessage(error, t('فشل التعيين')))
          },
        }
      )
      return
    }

    createTrip(
      {
        transport_order_id: orderId,
        driver_id: driverId,
        vehicle_id: vehicleId,
        planned_start_at: plannedStart ? fromDatetimeLocalValue(plannedStart) : null,
        notes: notes.trim() || null,
        container_ids: [shipmentContainerId],
      },
      {
        onSuccess: (created) => {
          attachIfMissing(created, () => onOpenChange(false))
        },
        onError: (error) => {
          const fields = getValidationErrors(error)
          if (fields) {
            const first = Object.values(fields).flat()[0]
            setFormError(first ?? t('تعذر تعيين النقل'))
            return
          }
          setFormError(getErrorMessage(error, t('فشل تعيين النقل')))
          toast.error(getErrorMessage(error, t('فشل تعيين النقل')))
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="break-all pe-8">
            {isUpdate ? t('تعديل التعيين للحاوية') : t('تعيين النقل للحاوية')}{' '}
            <span className="font-mono font-bold tracking-wide" dir="ltr">
              {titleNumber}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
          <p className="text-[11px] text-slate-400">{t('رقم الحاوية')}</p>
          <p className="break-all text-base font-bold tracking-wide text-slate-900" dir="ltr">
            {titleNumber}
          </p>
        </div>

        <TransportTripFleetAssignment
          trip={trip ?? undefined}
          driverId={driverId}
          vehicleId={vehicleId}
          onDriverChange={handleDriverChange}
          onVehicleChange={handleVehicleChange}
          standalone
          dense
        />

        {!isUpdate && (
          <div className="grid grid-cols-1 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-600">{t('موعد البدء المخطط (اختياري)')}</Label>
              <DateInput
                type="datetime-local"
                className="input py-2 text-sm"
                dir="ltr"
                value={plannedStart}
                onChange={(event) => setPlannedStart(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-600">{t('ملاحظات (اختياري)')}</Label>
              <textarea
                className="input min-h-[64px] py-2 text-sm"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
          </div>
        )}

        {formError && <p className="text-sm text-red-600">{formError}</p>}

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            
            {t('إلغاء')}
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {isUpdate ? t('حفظ التعيين') : t('تعيين النقل')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
