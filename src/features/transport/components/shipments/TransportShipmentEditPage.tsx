import { useEffect } from 'react'
import { useForm, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n/t'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import { useUpdateTransportShipment } from '../../hooks/useTransportShipments'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { TRANSPORT_SHIPMENT_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { TRANSACTION_NUMBER_EDITOR_ROLES } from '../../constants/transportShipment.constants'
import {
  blankToNull,
  transportShipmentEditSchema,
  type TransportShipmentEditValues,
  type TransportShipmentHeaderValues,
} from '../../schemas/transportShipment.schema'
import type { UpdateTransportShipmentPayload } from '../../types/transportShipment.type'
import { confirmPickupChoice, toHeaderValues } from '../../utils/transportShipmentForm.helpers'
import { placeOfPort, usePlaceOptions } from '@/features/places/hooks/usePlaceOptions'
import { TransportShipmentHeaderFields } from './TransportShipmentHeaderFields'
import { TransportShipmentContainersCard } from './TransportShipmentContainersCard'
import { TransportShipmentAttachmentsCard } from './TransportShipmentAttachmentsCard'

export function TransportShipmentEditPage() {
  const { shipmentId: rawId } = useParams()
  const shipmentId = Number.parseInt(rawId ?? '', 10)
  const [searchParams] = useSearchParams()
  const justCreated = searchParams.get('created') === '1'

  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canEdit = hasPermission(TRANSPORT_SHIPMENT_PERMISSIONS.update)
  const attachmentAccess = {
    canUpload: hasPermission('documents.store'),
    canReplace: hasPermission('documents.update'),
    canDelete: hasPermission('documents.destroy'),
  }
  const canCreateOrder = hasPermission(TRANSPORT_ORDER_PERMISSIONS.store)
  const hasRole = useAuthStore((state) => state.hasRole)
  const canEditNumber = canEdit && hasRole(TRANSACTION_NUMBER_EDITOR_ROLES)

  const { data: item, isLoading, isError, error } = useTransportWorkQueueItem(
    Number.isFinite(shipmentId) ? shipmentId : undefined
  )
  const { mutate: updateShipment, isPending } = useUpdateTransportShipment(shipmentId)

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm<TransportShipmentEditValues>({
    resolver: zodResolver(transportShipmentEditSchema),
  })

  const { data: places } = usePlaceOptions()

  useEffect(() => {
    if (item) reset({ ...toHeaderValues(item), transaction_number: item.transaction_number ?? '' })
  }, [item, reset])

  const onSubmit = ({ transaction_number, ...values }: TransportShipmentEditValues) => {
    if (!confirmPickupChoice(placeOfPort(places, values.port_of_entry_id), values.pickup_place_id)) return

    const payload: UpdateTransportShipmentPayload = blankToNull(values)
    // The number is sent only when an allowed role actually changed it —
    // the backend rejects the field for everyone else.
    const nextNumber = transaction_number?.trim().toUpperCase()
    if (canEditNumber && nextNumber && nextNumber !== item?.transaction_number) {
      payload.transaction_number = nextNumber
    }

    updateShipment(payload, {
      onError: (mutationError) => {
        const validationErrors = getValidationErrors(mutationError)
        if (validationErrors && !applyServerValidationErrors(validationErrors, setError)) {
          toast.error(getErrorMessage(mutationError, t('تعذر حفظ بيانات الشحنة')))
        }
      },
    })
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isError || !item) {
    return (
      <div className="p-8 text-center text-slate-500">
        {getErrorMessage(error, t('الشحنة غير موجودة أو ليست في مرحلة النقل'))}
      </div>
    )
  }

  const containers = item.cargo.containers ?? []

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
            <Link to="/transport/work-queue" className="transition-colors hover:text-navy-700">
              {t('شحنات النقل')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span dir="ltr">{item.transaction_number}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {t('شحنة')} <span dir="ltr">{item.transaction_number}</span>
          </h1>
          {item.client_reference_number ? (
            <p className="mt-1 text-sm text-slate-500">
              REF NO.:<span dir="ltr">{item.client_reference_number}</span>
            </p>
          ) : null}
        </div>
        <div className="flex gap-2">
          {canCreateOrder ? (
            <Link to={`/transport/work-queue/${item.shipment_id}/create-order`}>
              <Button>{t('إنشاء أمر النقل')}</Button>
            </Link>
          ) : null}
          <Link to="/transport/work-queue">
            <Button variant="outline">{t('العودة للقائمة')}</Button>
          </Link>
        </div>
      </div>

      {justCreated ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {t('تم تسجيل الشحنة. راجع المرفقات وبيانات الحاويات ثم أنشئ أمر النقل.')}
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit(onSubmit, () => toast.error(t('تعذر الحفظ — تحقق من الحقول المطلوبة')))}
        className="space-y-5"
      >
        <fieldset disabled={!canEdit} className="space-y-5">
          <TransportShipmentHeaderFields
            control={control as unknown as Control<TransportShipmentHeaderValues>}
            register={register as unknown as UseFormRegister<TransportShipmentHeaderValues>}
            errors={errors as FieldErrors<TransportShipmentHeaderValues>}
            onClientChange={() => {
              setValue('sub_client_id', null, { shouldDirty: true })
              setValue('client_contract_id', null, { shouldDirty: true })
            }}
            onPortPlace={(placeId) => {
              if (placeId) setValue('pickup_place_id', placeId, { shouldDirty: true, shouldValidate: true })
            }}
            transactionNumberField={
              canEditNumber
                ? { registration: register('transaction_number'), error: errors.transaction_number?.message }
                : undefined
            }
          />
        </fieldset>

        {canEdit ? (
          <div className="flex justify-end">
            <Button type="submit" disabled={isPending || !isDirty} className="min-w-[150px]">
              {isPending && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
              {t('حفظ البيانات')}
            </Button>
          </div>
        ) : null}
      </form>

      {item.cargo_form === 'container' || containers.length > 0 ? (
        <TransportShipmentContainersCard
          key={item.shipment_id}
          shipmentId={item.shipment_id}
          containers={containers}
          canEdit={canEdit}
          access={attachmentAccess}
        />
      ) : null}

      <div className="pb-8">
        <TransportShipmentAttachmentsCard shipmentId={item.shipment_id} access={attachmentAccess} />
      </div>
    </div>
  )
}
