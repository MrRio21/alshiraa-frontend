import { Controller, useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Lock, MapPin, Navigation, Trash2 } from 'lucide-react'
import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { DocumentType } from '@/features/document-types/types/documentType.type'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import {
  CONTAINER_SIZE_LABELS,
  CONTAINER_SIZES,
  CONTAINER_TYPE_LABELS,
  CONTAINER_TYPES,
  PICKUP_PLACE_TYPE_LABELS,
} from '../../constants/transportShipment.constants'
import { documentTypeLabel } from '../../hooks/useTransportDocumentTypes'
import {
  CONTAINER_PICKUP_PLACE_TYPES,
  type CreateTransportShipmentValues,
} from '../../schemas/transportShipment.schema'
import type { PendingNamedFile } from '../../utils/uploadPendingAttachments'
import { FieldError, PendingExtraFiles, PendingFilePicker, ToggleSwitch } from './shipmentFormParts'

/** Files picked for one container, keyed by document type id. */
export type ContainerPendingFiles = Record<number, File[]>

interface Props {
  index: number
  control: Control<CreateTransportShipmentValues>
  register: UseFormRegister<CreateTransportShipmentValues>
  errors: FieldErrors<CreateTransportShipmentValues>
  /** The shipment pickup is a port — every container is collected there. */
  shipmentHasPort: boolean
  canRemove: boolean
  onRemove: () => void
  documentTypes: DocumentType[]
  files: ContainerPendingFiles
  onFilesChange: (typeId: number, files: File[]) => void
  /** Extra named files — shown only when the "other attachment" type exists. */
  canAddExtras: boolean
  extras: PendingNamedFile[]
  onExtrasChange: (extras: PendingNamedFile[]) => void
  setOwnPickup: (value: boolean) => void
  setOwnDelivery: (value: boolean) => void
}

/**
 * One container of the intake form: identity, return date, Fasah appointment,
 * its own files, and — only when switched on — a pickup / delivery that
 * differs from the shipment.
 */
export function IntakeContainerSection({
  index,
  control,
  register,
  errors,
  shipmentHasPort,
  canRemove,
  onRemove,
  documentTypes,
  files,
  onFilesChange,
  canAddExtras,
  extras,
  onExtrasChange,
  setOwnPickup,
  setOwnDelivery,
}: Props) {
  const [ownPickup, ownDelivery, pickupType] = useWatch({
    control,
    name: [`containers.${index}.own_pickup`, `containers.${index}.own_delivery`, `containers.${index}.pickup_place_type`],
  })
  const rowErrors = errors.containers?.[index]
  const numberError = rowErrors?.container_number?.message

  return (
    <div className="overflow-hidden rounded-xl border-2 border-slate-300 bg-white shadow-sm">
      {/* Identity row */}
      <div className="grid grid-cols-2 items-center gap-2 p-3 md:grid-cols-[1.75rem_1.6fr_0.9fr_1.1fr_2fr_2.25rem]">
        <span className="hidden h-7 w-7 items-center justify-center rounded-full bg-navy-800 font-mono text-xs font-semibold text-white md:flex">
          {index + 1}
        </span>
        <Input
          {...register(`containers.${index}.container_number`)}
          dir="ltr"
          className={cn('col-span-2 h-9 font-mono uppercase md:col-span-1', numberError && 'border-red-400')}
          placeholder="MSKU1234567"
          maxLength={11}
          aria-label={t('رقم الحاوية')}
        />
        <select
          {...register(`containers.${index}.container_size`)}
          className="input h-9 w-full"
          dir="ltr"
          aria-label={t('الحجم')}
        >
          <option value="">{t('الحجم')}</option>
          {CONTAINER_SIZES.map((size) => (
            <option key={size} value={size}>
              {CONTAINER_SIZE_LABELS[size]}
            </option>
          ))}
        </select>
        <select {...register(`containers.${index}.container_type`)} className="input h-9 w-full" aria-label={t('النوع')}>
          <option value="">{t('النوع')}</option>
          {CONTAINER_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(CONTAINER_TYPE_LABELS[type])}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5">
          <span className="whitespace-nowrap text-xs text-slate-500">{t('موعد الرجوع')}</span>
          <Input type="date" className="h-9 min-w-0 flex-1" {...register(`containers.${index}.return_due_date`)} />
        </label>
        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center justify-self-end rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={t('حذف الحاوية')}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      {numberError ? <p className="-mt-1 px-3 pb-2 text-xs text-red-500 md:ps-12">{t(numberError)}</p> : null}

      {/* Files: client POD */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 px-3 py-2.5">
        {documentTypes.map((type) => (
          <PendingFilePicker
            key={type.id}
            compact
            label={documentTypeLabel(type)}
            files={files[type.id] ?? []}
            onChange={(next) => onFilesChange(type.id, next)}
          />
        ))}
      </div>

      {canAddExtras ? (
        <div className="border-t border-slate-100 px-3 py-2.5">
          <PendingExtraFiles compact files={extras} onChange={onExtrasChange} />
        </div>
      ) : null}

      {/* Places that differ from the shipment */}
      <div className="space-y-3 border-t border-slate-100 bg-slate-50/60 px-3 py-2.5">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {shipmentHasPort ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Lock className="h-3.5 w-3.5" />
              {t('الاستلام من ميناء الشحنة')}
            </span>
          ) : (
            <ToggleSwitch checked={!!ownPickup} onChange={setOwnPickup} label={t('موقع استلام مختلف')} />
          )}
          <ToggleSwitch checked={!!ownDelivery} onChange={setOwnDelivery} label={t('تسليم أو مستلم مختلف')} />
        </div>

        {ownPickup && !shipmentHasPort ? (
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-3 md:grid-cols-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 md:col-span-3">
              <MapPin className="h-3.5 w-3.5" />
              {t('استلام هذه الحاوية')}
            </p>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('النوع')}</Label>
              <select {...register(`containers.${index}.pickup_place_type`)} className="input h-9 w-full">
                {CONTAINER_PICKUP_PLACE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(PICKUP_PLACE_TYPE_LABELS[type])}
                  </option>
                ))}
              </select>
            </div>
            {pickupType === 'yard' ? (
              <div className="space-y-1.5">
                <Label className="text-xs">{t('الساحة')}</Label>
                <Controller
                  name={`containers.${index}.pickup_yard_id`}
                  control={control}
                  render={({ field }) => (
                    <ResourceOptionSelect resourcePath="yards" value={field.value ?? null} onChange={field.onChange} className="input h-9 w-full" />
                  )}
                />
                <FieldError message={rowErrors?.pickup_yard_id?.message} />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs">{t('المدينة')}</Label>
                <Controller
                  name={`containers.${index}.pickup_city_id`}
                  control={control}
                  render={({ field }) => (
                    <ResourceOptionSelect resourcePath="cities" value={field.value ?? null} onChange={field.onChange} className="input h-9 w-full" />
                  )}
                />
                <FieldError message={rowErrors?.pickup_city_id?.message} />
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs">{t('رابط الموقع')}</Label>
              <Input {...register(`containers.${index}.pickup_location_url`)} dir="ltr" className="h-9" placeholder="https://maps.google.com/..." />
              <FieldError message={rowErrors?.pickup_location_url?.message} />
            </div>
          </div>
        ) : null}

        {ownDelivery ? (
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-3 md:grid-cols-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 md:col-span-4">
              <Navigation className="h-3.5 w-3.5" />
              {t('تسليم هذه الحاوية')}
              <span className="font-normal text-slate-400">— {t('الحقل الفارغ يأخذ قيمة الشحنة')}</span>
            </p>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('مدينة التسليم')}</Label>
              <Controller
                name={`containers.${index}.delivery_city_id`}
                control={control}
                render={({ field }) => (
                  <ResourceOptionSelect resourcePath="cities" value={field.value ?? null} onChange={field.onChange} className="input h-9 w-full" />
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('رابط الموقع')}</Label>
              <Input {...register(`containers.${index}.location_url`)} dir="ltr" className="h-9" placeholder="https://maps.google.com/..." />
              <FieldError message={rowErrors?.location_url?.message} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('رقم المستلم')}</Label>
              <Input {...register(`containers.${index}.recipient_phone`)} dir="ltr" inputMode="tel" className="h-9" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('اسم المستلم')}</Label>
              <Input {...register(`containers.${index}.recipient_name`)} className="h-9" />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
