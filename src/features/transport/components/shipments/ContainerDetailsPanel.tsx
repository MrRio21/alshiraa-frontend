import { useState } from 'react'
import { Loader2, MapPin, Navigation, Save } from 'lucide-react'
import { PlaceSelect } from '@/features/places/components/PlaceSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ShipmentDocument } from '@/features/transport/types/shipmentWorkflow.type'
import type { DocumentType } from '@/features/document-types/types/documentType.type'
import { t } from '@/i18n/t'
import type { TransportShipmentContainerInput } from '../../types/transportShipment.type'
import type { TransportWorkQueueContainer } from '../../types/transportWorkQueue.type'
import { useShipmentDocumentActions } from '../../hooks/useTransportDocumentTypes'
import { AttachmentRow, ExtraFilesSection, type AttachmentAccess } from './TransportShipmentAttachmentsCard'
import { ToggleSwitch } from './shipmentFormParts'

const URL_PATTERN = /^https?:\/\//i

interface Props {
  shipmentId: number
  container: TransportWorkQueueContainer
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
  const [pickupPlaceId, setPickupPlaceId] = useState<number | null>(container.pickup_place_id ?? null)
  const [pickupUrl, setPickupUrl] = useState(container.pickup_location_url ?? '')
  const [ownDelivery, setOwnDelivery] = useState(container.uses_shipment_delivery === false)
  const [deliveryPlaceId, setDeliveryPlaceId] = useState<number | null>(container.delivery_place_id ?? null)
  const [deliveryUrl, setDeliveryUrl] = useState(container.location_url ?? '')
  const [recipientName, setRecipientName] = useState(container.recipient_name ?? '')
  const [recipientPhone, setRecipientPhone] = useState(container.recipient_phone ?? '')
  const [error, setError] = useState<string | null>(null)

  const save = () => {
    if (ownPickup) {
      if (!pickupPlaceId) return setError(t('اختر مكان الاستلام'))
      if (pickupUrl.trim() && !URL_PATTERN.test(pickupUrl.trim())) return setError(t('الرابط يجب أن يبدأ بـ http:// أو https://'))
    }
    if (ownDelivery && deliveryUrl.trim() && !URL_PATTERN.test(deliveryUrl.trim())) {
      return setError(t('الرابط يجب أن يبدأ بـ http:// أو https://'))
    }
    setError(null)

    const payload: Partial<TransportShipmentContainerInput> = {}

    if (ownPickup) {
      Object.assign(payload, {
        pickup_place_id: pickupPlaceId,
        pickup_location_url: pickupUrl.trim() || null,
      })
    } else if (container.uses_shipment_pickup === false) {
      payload.uses_shipment_pickup = true
    }

    if (ownDelivery) {
      Object.assign(payload, {
        // Not chosen → the shipment's delivery place stays.
        ...(deliveryPlaceId ? { delivery_place_id: deliveryPlaceId } : {}),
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
          <ToggleSwitch checked={ownPickup} onChange={setOwnPickup} label={t('موقع استلام مختلف')} disabled={!canEdit} />
          <ToggleSwitch checked={ownDelivery} onChange={setOwnDelivery} label={t('تسليم أو مستلم مختلف')} disabled={!canEdit} />
        </div>

        {ownPickup ? (
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-3 md:grid-cols-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 md:col-span-2">
              <MapPin className="h-3.5 w-3.5" />
              {t('استلام هذه الحاوية')}
            </p>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('مكان الاستلام')}</Label>
              <PlaceSelect value={pickupPlaceId} onChange={setPickupPlaceId} className="input h-9 w-full" />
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
              <Label className="text-xs">{t('مكان التسليم')}</Label>
              <PlaceSelect value={deliveryPlaceId} onChange={setDeliveryPlaceId} className="input h-9 w-full" />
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
