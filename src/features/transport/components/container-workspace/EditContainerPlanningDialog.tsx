import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { TransportOrderDefaultPlanningFields } from '../orders/TransportOrderDefaultPlanningFields'
import {
  transportOrderContainerPlanningFormToPayload,
  transportOrderContainerToPlanningForm,
  transportOrderPlanningSchema,
  type TransportOrderPlanningFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { useUpdateTransportOrderContainerPlanning } from '../../hooks/useTransportOrders'
import { containerNumberLabel } from '../../utils/containerWorkspace.helpers'
import { formatTransportCityName, formatPlanningLocationName } from '../../utils/transportOrder.helpers'
import { containerPlanningSourceLabel } from '../../utils/transportOrderContainer.helpers'
import type { TransportOrder, TransportOrderContainer } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

interface EditContainerPlanningDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: TransportOrder
  container: TransportOrderContainer
}

export function EditContainerPlanningDialog({
  open,
  onOpenChange,
  order,
  container,
}: EditContainerPlanningDialogProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate, isPending } = useUpdateTransportOrderContainerPlanning()
  const original = transportOrderContainerToPlanningForm(container, order)
  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm<TransportOrderPlanningFormInput>({
    resolver: zodResolver(transportOrderPlanningSchema),
    defaultValues: original,
  })

  const titleNumber = containerNumberLabel({
    container_number: container.container_number ?? container.shipment_container?.container_number,
    shipment_container_id: container.shipment_container_id,
  })

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      reset(transportOrderContainerToPlanningForm(container, order))
      setFormError(null)
    }
    onOpenChange(nextOpen)
  }

  const onSubmit = (data: TransportOrderPlanningFormInput) => {
    setFormError(null)
    const payload = transportOrderContainerPlanningFormToPayload(
      data,
      transportOrderContainerToPlanningForm(container, order)
    )
    if (!payload) {
      onOpenChange(false)
      return
    }
    mutate(
      {
        orderId: order.id,
        containerId: container.id,
        data: payload,
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (error) => {
          const fields = getValidationErrors(error)
          if (fields && applyServerValidationErrors(fields, setError)) return
          setFormError(getErrorMessage(error, t('فشل تحديث بيانات الحاوية')))
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="break-all pe-8">
            {t('تعديل بيانات الحاوية')}{' '}
            <span className="font-mono font-bold tracking-wide" dir="ltr">
              {titleNumber}
            </span>
          </DialogTitle>
        </DialogHeader>

        <p className="text-xs text-slate-500">{containerPlanningSourceLabel(container)}</p>

        <form className="space-y-3" onSubmit={handleSubmit(onSubmit)}>
          <TransportOrderDefaultPlanningFields
            control={control}
            register={register}
            setValue={setValue}
            errors={errors}
            helperText=""
            title={t('الوجهة')}
            pickupTitle={t('الاستلام')}
            deliveryTitle={t('التسليم')}
            receiverTitle={t('بيانات المستلم')}
            pickupCityFallback={cityFallback(container.pickup?.city ?? order.pickup_city)}
            pickupLocationFallback={locationFallback(container.pickup?.location ?? order.pickup?.location)}
            deliveryCityFallback={cityFallback(container.delivery?.city ?? order.delivery_city)}
            deliveryLocationFallback={locationFallback(
              container.delivery?.location ?? order.delivery?.location
            )}
          />

          {formError ? <p className="text-sm text-red-600">{formError}</p> : null}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('إلغاء')}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('حفظ')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function cityFallback(city?: { id?: number; name_ar?: string | null; name_en?: string | null } | null) {
  if (!city?.id) return null
  const name = formatTransportCityName(city)
  return name ? { id: city.id, name } : null
}

function locationFallback(
  location?: {
    id?: number
    name?: string | null
    name_ar?: string | null
    name_en?: string | null
    location_code?: string | null
  } | null
) {
  if (!location?.id) return null
  const name = formatPlanningLocationName(location)
  return name ? { id: location.id, name } : null
}
