import { useState } from 'react'
import { Loader2, Lock, MapPin, Navigation, Save } from 'lucide-react'
import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ShipmentDocument } from '@/features/shipments/types/clearanceWorkflow.type'
import type { DocumentType } from '@/features/document-types/types/documentType.type'
import { t } from '@/i18n/t'
import { PICKUP_PLACE_TYPE_LABELS } from '../../constants/transportShipment.constants'
import { CONTAINER_PICKUP_PLACE_TYPES } from '../../schemas/transportShipment.schema'
import type { TransportShipmentContainerInput } from '../../types/transportShipment.type'
import type { TransportWorkQueueContainer } from '../../types/transportWorkQueue.type'
import { useShipmentDocumentActions } from '../../hooks/useTransportDocumentTypes'
import { AttachmentRow, ExtraFilesSection, type AttachmentAccess } from './TransportShipmentAttachmentsCard'
import { ToggleSwitch } from './shipmentFormParts'

const URL_PATTERN = /^https?:\/\//i

interface Props {
  shipmentId: number
  container: TransportWorkQueueContainer
  shipmentHasPort: boolean
  canEdit: boolean
  access: AttachmentAccess
  /** Client POD, Fasah appointment. */
  documentTypes: DocumentType[]
  /** "Other attachment" — extra named files for this container. */
  otherType: DocumentType | null
  /** This container's files only. */
  documents: ShipmentDocument[]
  isSaving: boolean
  onSave: (payload: Partial<TransportShipmentContainerInput>) => void
}

/**
 * One saved container: Fasah appointment, its own pickup / delivery (or the
 * shipment's), and its files (client POD, Fasah appointment).
 */
export function ContainerDetailsPanel({
  shipmentId,
  container,
  shipmentHasPort,
  canEdit,
  access,
  documentTypes,
  otherType,
  documents,
  isSaving,
  onSave,
}: Props) {
  const actions = useShipmentDocumentActions(shipmentId)
  const containerId = container.id
  const [ownPickup, setOwnPickup] = useState(container.uses_shipment_pickup === false)
  const [pickupType, setPickupType] = useState<'yard' | 'city'>(
    container.pickup_place_type === 'yard' ? 'yard' : 'city'
  )
  const [pickupYardId, setPickupYardId] = useState<number | null>(container.pickup_yard_id ?? null)
  const [pickupCityId, setPickupCityId] = useState<number | null>(container.pickup_city_id ?? null)
  const [pickupUrl, setPickupUrl] = useState(container.pickup_location_url ?? '')
  const [ownDelivery, setOwnDelivery] = useState(container.uses_shipment_delivery === false)
  const [deliveryCityId, setDeliveryCityId] = useState<number | null>(container.delivery_city_id ?? null)
  const [deliveryUrl, setDeliveryUrl] = useState(container.location_url ?? '')
  const [recipientName, setRecipientName] = useState(container.recipient_name ?? '')
  const [recipientPhone, setRecipientPhone] = useState(container.recipient_phone ?? '')
  const [error, setError] = useState<string | null>(null)

  const save = () => {
    if (ownPickup && !shipmentHasPort) {
      if (pickupType === 'yard' && !pickupYardId) return setError(t('اختر ساحة الاستلام'))
      if (pickupType === 'city' && !pickupCityId) return setError(t('اختر مدينة الاستلام'))
      if (pickupUrl.trim() && !URL_PATTERN.test(pickupUrl.trim())) return setError(t('الرابط يجب أن يبدأ بـ http:// أو https://'))
    }
    if (ownDelivery && deliveryUrl.trim() && !URL_PATTERN.test(deliveryUrl.trim())) {
      return setError(t('الرابط يجب أن يبدأ بـ http:// أو https://'))
    }
    setError(null)

    const payload: Partial<TransportShipmentContainerInput> = {}

    if (!shipmentHasPort) {
      if (ownPickup) {
        Object.assign(payload, {
          pickup_place_type: pickupType,
          pickup_yard_id: pickupType === 'yard' ? pickupYardId : null,
          pickup_city_id: pickupType === 'city' ? pickupCityId : null,
          pickup_location_url: pickupUrl.trim() || null,
        })
      } else if (container.uses_shipment_pickup === false) {
        payload.uses_shipment_pickup = true
      }
    }

    if (ownDelivery) {
      Object.assign(payload, {
        delivery_city_id: deliveryCityId,
        location_url: deliveryUrl.trim() || null,
        recipient_name: recipientName.trim() || null,
        recipient_phone: recipientPhone.trim() || null,
      })
    } else if (container.uses_shipment_delivery === false) {
      payload.uses_shipment_delivery = true
    }

    onSave(payload)
  }

  return (
    <div className="space-y-3 bg-slate-50/70 px-3 py-3">
      <fieldset disabled={!canEdit} className="space-y-3">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {shipmentHasPort ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Lock className="h-3.5 w-3.5" />
              {t('الاستلام من ميناء الشحنة')}
            </span>
          ) : (
            <ToggleSwitch checked={ownPickup} onChange={setOwnPickup} label={t('موقع استلام مختلف')} disabled={!canEdit} />
          )}
          <ToggleSwitch checked={ownDelivery} onChange={setOwnDelivery} label={t('تسليم أو مستلم مختلف')} disabled={!canEdit} />
        </div>

        {ownPickup && !shipmentHasPort ? (
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-3 md:grid-cols-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 md:col-span-3">
              <MapPin className="h-3.5 w-3.5" />
              {t('استلام هذه الحاوية')}
            </p>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('النوع')}</Label>
              <select
                className="input h-9 w-full"
                value={pickupType}
                onChange={(event) => setPickupType(event.target.value as 'yard' | 'city')}
              >
                {CONTAINER_PICKUP_PLACE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(PICKUP_PLACE_TYPE_LABELS[type])}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{pickupType === 'yard' ? t('الساحة') : t('المدينة')}</Label>
              {pickupType === 'yard' ? (
                <ResourceOptionSelect resourcePath="yards" value={pickupYardId} onChange={setPickupYardId} className="input h-9 w-full" />
              ) : (
                <ResourceOptionSelect resourcePath="cities" value={pickupCityId} onChange={setPickupCityId} className="input h-9 w-full" />
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('رابط الموقع')}</Label>
              <Input value={pickupUrl} onChange={(event) => setPickupUrl(event.target.value)} dir="ltr" className="h-9" />
            </div>
          </div>
        ) : null}

        {ownDelivery ? (
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-3 md:grid-cols-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 md:col-span-4">
              <Navigation className="h-3.5 w-3.5" />
              {t('تسليم هذه الحاوية')}
            </p>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('مدينة التسليم')}</Label>
              <ResourceOptionSelect resourcePath="cities" value={deliveryCityId} onChange={setDeliveryCityId} className="input h-9 w-full" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('رابط الموقع')}</Label>
              <Input value={deliveryUrl} onChange={(event) => setDeliveryUrl(event.target.value)} dir="ltr" className="h-9" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('رقم المستلم')}</Label>
              <Input value={recipientPhone} onChange={(event) => setRecipientPhone(event.target.value)} dir="ltr" inputMode="tel" className="h-9" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('اسم المستلم')}</Label>
              <Input value={recipientName} onChange={(event) => setRecipientName(event.target.value)} className="h-9" />
            </div>
          </div>
        ) : null}

        {canEdit ? (
          <div className="flex items-center justify-end gap-3">
            {error ? <p className="text-xs text-red-500">{error}</p> : null}
            <Button type="button" size="sm" onClick={save} disabled={isSaving}>
              {isSaving ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Save className="me-2 h-4 w-4" />}
              {t('حفظ الحاوية')}
            </Button>
          </div>
        ) : null}
      </fieldset>

      {documentTypes.length > 0 ? (
        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white px-3">
          {documentTypes.map((type) => (
            <AttachmentRow
              key={type.id}
              compact
              shipmentId={shipmentId}
              type={type}
              files={documents.filter((document) => document.document_type_id === type.id)}
              access={access}
              isUploading={actions.upload.isPending && actions.upload.variables?.typeId === type.id}
              onUpload={(file) => actions.upload.mutate({ typeId: type.id, file, containerId })}
              onReplace={(documentId, file) => actions.replace.mutate({ documentId, file })}
              onDelete={(documentId) => actions.remove.mutate(documentId)}
              replacingId={actions.replacingId}
              deletingId={actions.deletingId}
            />
          ))}
        </div>
      ) : null}

      {otherType ? (
        <div className="bg-white">
          <ExtraFilesSection
            compact
            shipmentId={shipmentId}
            files={documents.filter((document) => document.document_type_id === otherType.id)}
            access={access}
            isAdding={actions.upload.isPending && actions.upload.variables?.typeId === otherType.id}
            onAdd={(title, file) => actions.upload.mutate({ typeId: otherType.id, file, title, containerId })}
            onReplace={(documentId, file) => actions.replace.mutate({ documentId, file })}
            onDelete={(documentId) => actions.remove.mutate(documentId)}
            replacingId={actions.replacingId}
            deletingId={actions.deletingId}
          />
        </div>
      ) : null}
    </div>
  )
}
