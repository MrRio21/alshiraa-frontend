import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ChevronLeft, Link2, Loader2 } from 'lucide-react'
import { useCreateYardEntry, useNextEntryNumber, useUpdateYardEntry, useYardEntry } from '../hooks/useYardEntries'
import { yardEntrySchema, type YardEntryFormInput } from '../schemas/yardEntry.schema'
import type { CreateYardEntryInput, UpdateYardEntryInput } from '../types/yardEntry.type'
import {
  ENTRY_TYPES,
  ENTRY_TYPE_LABELS,
  getEntryYardName,
} from '../types/yardEntry.type'
import { isAnotherDay } from '../utils/corrections'
import { emptyToNull, toDateTimeLocalValue } from '../utils/yardStay'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { useCurrentYard } from '@/features/yards/hooks/useCurrentYard'
import { useYardMap } from '@/features/yards/hooks/useYardMap'
import { CARGO_TYPE_LABELS, type YardCargoType } from '@/features/yards/types/yardMap.type'
import { ContainerTypeSelect } from '@/features/yard-container-types/components/ContainerTypeSelect'
import { freePlaces } from '@/features/yards/utils/yardMap'
import { SearchableOptionSelect } from '@/components/shared/SearchableOptionSelect'
import { getValidationErrors } from '@/lib/axios'
import { ENTRY_DEFAULTS, entryPayload, extraOf, isExtraFilled, optionalNumber, ownerTypeOf, PERSON_FORM_FIELDS } from '../utils/entryForm'
import { previewEntryNumber } from '../utils/entryNumber'
import { EMPTY_TERMS, termsComplete, type PricingMode, type StorageTerms } from '../utils/storageTerms'
import { ChoiceGroup } from './form/ChoiceGroup'
import { ContainerLoadChoice } from './form/ContainerLoadChoice'
import { ExtraSections, type ExtraSection } from './form/ExtraSections'
import { entryExtraSections } from './form/entryExtraSections'
import { Field } from './form/Field'
import { OwnerFields } from './form/OwnerFields'
import { CorrectionReason } from './form/CorrectionReason'
import { TariffFields } from './form/TariffFields'
import { PricingModePicker, StorageTermsFields } from './form/StorageTermsFields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ShipmentSelect } from '@/features/transport/components/shared/ShipmentSelect'
import { TransportOrderSelect } from '@/features/transport/components/shared/TransportOrderSelect'
import { ShipmentContainerSelect } from './ShipmentContainerSelect'
import { t } from '@/i18n/t'

const selectClassName = 'input w-full'

/** Linking to a shipment or a transport order is hidden for now; true brings it back. */
const SHOW_LINKS: boolean = false

export function YardEntryFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const entryId = id ? parseInt(id, 10) : 0

  const { data: entry, isLoading: isLoadingEntry } = useYardEntry(isEdit ? entryId : undefined)
  const { mutate: createEntry, isPending: isCreating } = useCreateYardEntry()
  const { mutate: updateEntry, isPending: isUpdating } = useUpdateYardEntry()
  const isPending = isCreating || isUpdating

  // Coming from a place on the yard map.
  const [searchParams] = useSearchParams()
  const { yards, yard: currentYard, hasChoice, choose } = useCurrentYard()
  const linkedYardId = Number(searchParams.get('yard_id'))
  const isLinkedYard = yards.some((yard) => yard.id === linkedYardId)
  useEffect(() => {
    if (isLinkedYard) choose(linkedYardId)
  }, [isLinkedYard, linkedYardId, choose])
  const selectedYardId = isEdit ? (entry?.yard_id ?? null) : (currentYard?.id ?? null)

  const [openExtra, setOpenExtra] = useState<string | null>(null)
  const [lastSaved, setLastSaved] = useState<{ id: number; number: string } | null>(null)
  const [idImage, setIdImage] = useState<File | null>(null)
  const [removeIdImage, setRemoveIdImage] = useState(false)
  const [mode, setMode] = useState<PricingMode>('agreement')
  const [terms, setTerms] = useState<StorageTerms>(EMPTY_TERMS)
  const [showTermErrors, setShowTermErrors] = useState(false)

  const { data: map, isLoading: isLoadingMap } = useYardMap(isEdit ? 0 : (selectedYardId ?? 0))
  const places = map ? freePlaces(map) : []

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    getValues,
    setValue,
    setError,
    formState: { errors },
  } = useForm<YardEntryFormInput>({
    resolver: zodResolver(yardEntrySchema),
    defaultValues: { ...ENTRY_DEFAULTS, yard_slot_id: Number(searchParams.get('yard_slot_id')) || null },
  })

  const shipmentId = watch('shipment_id') ?? null
  const cargoType = watch('cargo_type') ?? null
  const enteredAt = watch('entered_at')
  const { data: nextNumber } = useNextEntryNumber(enteredAt, !isEdit)
  const chosenSlot = watch('yard_slot_id') ?? null
  const place = places.find((free) => free.slotId === chosenSlot)
  const chosenClient = watch('owner_type') === 'person' ? null : (watch('client_id') ?? null)
  const savedClient = entry?.is_walk_in ? null : entry?.client_id
  // Corrected by who may, with a reason (YardChargeGuard on the server).
  const isCorrection = Boolean(entry) && (isAnotherDay(enteredAt, entry!.entered_at) || (entry!.exit != null && entry!.client_id != null && chosenClient !== savedClient))
  const entryNumber = isEdit ? entry?.entry_number : nextNumber && previewEntryNumber(nextNumber, place?.label)

  useEffect(() => {
    if (!entry) return
    reset({
      owner_type: ownerTypeOf(entry),
      entry_reference_number: entry.entry_reference_number ?? '',
      entry_type: entry.entry_type,
      cargo_type: entry.cargo_type ?? null,
      container_number: entry.container_number ?? '',
      container_type_id: entry.container_type_id ?? null,
      container_load: entry.container_load ?? null,
      bayan_number: entry.bayan_number ?? '',
      client_id: entry.is_walk_in ? null : entry.client_id,
      shipment_id: entry.shipment_id,
      shipment_container_id: entry.shipment_container_id,
      transport_order_id: entry.transport_order_id,
      external_reference: entry.external_reference ?? '',
      external_customer_name: entry.external_customer_name ?? '',
      item_description: entry.item_description ?? '',
      goods_description: entry.goods_description ?? '',
      condition_on_entry: entry.condition_on_entry ?? '',
      notes: entry.notes ?? '',
      inspection_notes: entry.inspection_notes ?? '',
      special_instructions: entry.special_instructions ?? '',
      free_days: entry.free_days,
      entered_at: toDateTimeLocalValue(entry.entered_at),
      expected_exit_at: toDateTimeLocalValue(entry.expected_exit_at),
      // Decimals arrive as text.
      weight_kg: optionalNumber(entry.weight_kg),
      volume_cbm: optionalNumber(entry.volume_cbm),
      packages_count: entry.packages_count,
      seal_number: entry.seal_number ?? '',
      driver_name: (entry.is_walk_in && entry.external_customer_name) || entry.driver_name || '',
      driver_phone: (entry.is_walk_in && entry.external_customer_phone) || entry.driver_phone || '',
      driver_id_number: (entry.is_walk_in && entry.external_customer_id_number) || entry.driver_id_number || '',
      vehicle_plate: entry.vehicle_plate ?? '',
      transport_notice_number: entry.transport_notice_number ?? '',
      condition_status: entry.condition_status,
      storage_type: entry.storage_type,
      pricing_basis: entry.pricing_basis,
      price: optionalNumber(entry.price),
      grace_period_hours: entry.grace_period_hours,
      is_hazardous: entry.is_hazardous,
      is_refrigerated: entry.is_refrigerated,
      needs_special_handling: entry.needs_special_handling,
      scanned_by_device: entry.scanned_by_device ?? '',
    })
    setMode(entry.agreed_days != null ? 'agreement' : 'tariff')
    setTerms({
      days: String(entry.agreed_days ?? ''),
      price: entry.agreed_price != null ? String(Number(entry.agreed_price)) : '',
      extraRate: entry.extra_day_rate != null ? String(Number(entry.extra_day_rate)) : '',
    })
  }, [entry, reset])

  /** An error in a closed group would not be seen. */
  const revealField = (field: string) => {
    const group = extraOf(field, cargoType)
    if (group) setOpenExtra(group)
  }

  const onServerError = (error: unknown) => {
    for (const [name, messages] of Object.entries(getValidationErrors(error) ?? {})) {
      const field: string = PERSON_FORM_FIELDS[name] ?? name
      if (field === 'driver_id_image') setOpenExtra('driver')
      if (field in yardEntrySchema.shape) {
        setError(field as keyof YardEntryFormInput, { message: messages[0] })
        revealField(field)
      }
    }
  }

  /** Ready for the next container: what usually repeats stays, the rest is emptied. */
  const startNext = () => {
    const { entry_type, cargo_type, container_type_id, container_load, client_id, bayan_number, shipment_id, external_reference, external_customer_name } = getValues()
    const { free_days, storage_type, pricing_basis, price, grace_period_hours, expected_exit_at } = getValues()
    // The same person may bring the next one too; a client's driver is asked again.
    const { owner_type, driver_name, driver_phone, driver_id_number, vehicle_plate } = getValues()
    const isPerson = owner_type === 'person'
    reset({
      ...ENTRY_DEFAULTS,
      ...{ entry_type, cargo_type, container_type_id, container_load, client_id, bayan_number, shipment_id, external_reference, external_customer_name },
      ...{ free_days, storage_type, pricing_basis, price, grace_period_hours, expected_exit_at },
      ...(isPerson && { owner_type, driver_name, driver_phone, driver_id_number, vehicle_plate }),
    })
    if (!isPerson) setIdImage(null)
    setOpenExtra(null)
    document.getElementById('entry-place')?.focus()
  }

  const onSubmit = (data: YardEntryFormInput, event?: React.BaseSyntheticEvent) => {
    const submitter = (event?.nativeEvent as SubmitEvent | undefined)?.submitter as HTMLButtonElement | null | undefined
    const addNext = submitter?.name === 'next'
    if (mode === 'agreement' && !termsComplete(terms)) {
      setShowTermErrors(true)
      toast.error(t('أكمل مدة الاتفاق وسعرها وسعر اليوم الإضافي'))
      return
    }
    // The place may have been filled since it was chosen.
    if (!isEdit && data.yard_slot_id && !place) {
      setError('yard_slot_id', { message: t('هذا المكان لم يعد متاحًا، اختر غيره') })
      return
    }

    const shared = entryPayload(data, { mode, terms, idImage, keepParcelFields: isEdit })

    if (isEdit) {
      const payload: UpdateYardEntryInput = { ...shared, ...(removeIdImage && !idImage && { remove_driver_id_image: true }), ...(isCorrection && { correction_reason: emptyToNull(data.correction_reason) }) }
      updateEntry(
        { id: entryId, data: payload },
        { onSuccess: () => navigate(`/yard-entries/${entryId}`), onError: onServerError },
      )
      return
    }

    if (!selectedYardId) return
    const payload: CreateYardEntryInput = {
      ...shared,
      yard_id: selectedYardId,
      yard_slot_id: place?.slotId ?? null,
      slot_level: place?.level ?? null,
    }
    createEntry(payload, {
      onSuccess: (created) => {
        if (!addNext) {
          navigate(`/yard-entries/${created.id}`)
          return
        }
        setLastSaved({ id: created.id, number: created.entry_number })
        startNext()
      },
      onError: onServerError,
    })
  }

  if (isEdit && isLoadingEntry) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  const values = watch()
  const savedIdImage =
    entry?.driver_id_image_url && !removeIdImage
      ? { url: entry.driver_id_image_url, name: entry.driver_id_image_name ?? null }
      : null
  const itemDescription = (
    <Field label={t('وصف الحمولة')} htmlFor="item-description" error={errors.item_description?.message}>
      <Input id="item-description" {...register('item_description')} />
    </Field>
  )

  const idImageField = {
    file: idImage,
    saved: savedIdImage,
    onPick: setIdImage,
    onRemove: () => {
      setIdImage(null)
      setRemoveIdImage(true)
    },
  }
  const [cargoSection, ...otherSections] = entryExtraSections({ register, errors, values, idImage: idImageField })
  const linksSection: ExtraSection = {
    id: 'links',
    label: t('الربط بشحنة أو أمر نقل'),
    icon: <Link2 className="h-4 w-4" />,
    filled: isExtraFilled('links', values),
    content: (
      <>
        <Field label={t('الشحنة')}>
          <Controller
            name="shipment_id"
            control={control}
            render={({ field }) => (
              <ShipmentSelect
                value={field.value ?? null}
                onChange={(shipment) => {
                  field.onChange(shipment)
                  setValue('shipment_container_id', null)
                }}
                onShipmentSelected={(shipment) => {
                  if (shipment.client_id) setValue('client_id', shipment.client_id, { shouldValidate: true })
                }}
              />
            )}
          />
        </Field>
        {shipmentId != null && (
          <Field label={t('حاوية الشحنة')}>
            <Controller
              name="shipment_container_id"
              control={control}
              render={({ field }) => (
                <ShipmentContainerSelect
                  shipmentId={shipmentId}
                  value={field.value ?? null}
                  onChange={field.onChange}
                  onNumber={(number) => setValue('container_number', number)}
                  className={selectClassName}
                />
              )}
            />
          </Field>
        )}
        <Field label={t('أمر النقل')}>
          <Controller
            name="transport_order_id"
            control={control}
            render={({ field }) => <TransportOrderSelect value={field.value ?? null} onChange={field.onChange} />}
          />
        </Field>
        <Field label={t('نوع الدخول')}>
          <select {...register('entry_type')} className={selectClassName}>
            {ENTRY_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(ENTRY_TYPE_LABELS[type])}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('المرجع الخارجي')} error={errors.external_reference?.message}>
          <Input {...register('external_reference')} dir="ltr" />
        </Field>
        <Field label={t('الرقم المرجعي للدخول')} error={errors.entry_reference_number?.message}>
          <Input {...register('entry_reference_number')} dir="ltr" />
        </Field>
        <p className="text-xs text-slate-500 sm:col-span-2 lg:col-span-3">
          {t('الروابط الاختيارية معلوماتية فقط ولن تغيّر الشحنة أو النقل.')}
        </p>
      </>
    ),
  }
  const extras = [cargoSection, ...(SHOW_LINKS ? [linksSection] : []), ...otherSections]

  return (
    <div className="mx-auto max-w-5xl space-y-4 animate-slide-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-sm text-slate-500">
            <Link to="/yard-entries" className="transition-colors hover:text-navy-700">
              {t('سجلات الدخول')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{isEdit ? t('تعديل سجل الدخول') : t('تسجيل دخول')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? t('تعديل سجل الدخول') : t('تسجيل دخول للساحة')}
          </h1>
        </div>
        {!isEdit && (
          <Link to="/yards/inbound">
            <Button variant="outline">{t('تسجيل دخول دفعة')}</Button>
          </Link>
        )}
      </div>

      {lastSaved && (
        <p role="status" className="flex flex-wrap items-center gap-x-2 rounded-lg border border-brand-green/40 bg-brand-green/10 px-4 py-2 text-sm text-slate-700">
          {t('آخر تسجيل:')}
          <Link to={`/yard-entries/${lastSaved.id}`} className="font-mono font-semibold text-navy-700 hover:underline">
            <bdi dir="ltr">{lastSaved.number}</bdi>
          </Link>
        </p>
      )}

      <form
        onSubmit={handleSubmit(onSubmit, (invalid) => {
          const [field, error] = Object.entries(invalid)[0] ?? []
          if (field) revealField(field)
          toast.error(error?.message ?? t('بيانات غير صالحة'))
        })}
        className="card"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-t-2xl border-b border-slate-100 bg-slate-50 px-4 py-3 sm:px-6">
          <span className="text-sm text-slate-500">{t('كود الدخول')}</span>
          {entryNumber ? (
            <output className="font-mono text-lg font-bold text-navy-700" dir="ltr" aria-label={t('كود الدخول')}>
              {entryNumber}
            </output>
          ) : (
            <span className="text-sm text-slate-600">{t('يتولد تلقائيًا عند التسجيل')}</span>
          )}
        </div>

        <div className="space-y-5 p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {hasChoice && (
              <Field label={t('الساحة')} htmlFor="entry-yard" required>
                <YardSelect
                  id="entry-yard"
                  value={selectedYardId}
                  savedName={entry && getEntryYardName(entry)}
                  disabled={isEdit}
                  onChange={(yardId) => {
                    if (yardId === null) return
                    choose(yardId)
                    setValue('yard_slot_id', null)
                  }}
                  className={selectClassName}
                />
              </Field>
            )}
            {!isEdit && (
              <Field label={t('المكان')} htmlFor="entry-place" error={errors.yard_slot_id?.message}>
                <SearchableOptionSelect
                  id="entry-place"
                  options={places.map((free) => ({
                    id: free.slotId,
                    name: free.zone ? `${free.label} — ${free.zone.name_ar}` : free.label,
                  }))}
                  isLoading={isLoadingMap}
                  value={place ? place.slotId : null}
                  onChange={(slotId) => setValue('yard_slot_id', slotId)}
                  disabled={!selectedYardId}
                  emptyLabel={t('— بدون مكان —')}
                  searchPlaceholder={t('ابحث بكود المكان...')}
                />
                {errors.yard_slot_id ? null : chosenSlot && map && !place ? (
                  <p className="text-sm text-red-500">{t('هذا المكان لم يعد متاحًا، اختر غيره')}</p>
                ) : map && places.length === 0 ? (
                  <p className="text-sm text-amber-600">{t('لا توجد مواقع متاحة في هذه الساحة')}</p>
                ) : null}
              </Field>
            )}
            <Field label={t('وقت الدخول')} htmlFor="entered-at" error={errors.entered_at?.message}>
              <Input id="entered-at" type="datetime-local" {...register('entered_at')} dir="ltr" />
              {!isEdit && <p className="text-xs text-slate-500">{t('اتركه فارغًا لتسجيل الوقت الحالي')}</p>}
            </Field>
            {isCorrection && <CorrectionReason field={register('correction_reason')} error={errors.correction_reason?.message} />}
            <Field label={t('النوع')}>
              <ChoiceGroup<YardCargoType>
                label={t('النوع')}
                value={cargoType}
                onChange={(value) => {
                  setValue('cargo_type', value)
                  if (value === 'parcels') setOpenExtra('cargo')
                }}
                options={(['container', 'parcels', 'tank'] as const).map((value) => ({
                  value,
                  label: t(CARGO_TYPE_LABELS[value]),
                }))}
              />
            </Field>
            {cargoType === 'parcels' ? (
              itemDescription
            ) : (
              <Field
                label={cargoType === 'tank' ? t('رقم التانك') : t('رقم الحاوية')}
                htmlFor="container-number"
                error={errors.container_number?.message}
              >
                <Input id="container-number" {...register('container_number')} dir="ltr" className="font-mono" autoComplete="off" />
              </Field>
            )}
            {cargoType !== 'parcels' && cargoType !== 'tank' && (
              <Field label={t('نوع الحاوية')} htmlFor="container-type" error={errors.container_type_id?.message}>
                <Controller
                  name="container_type_id"
                  control={control}
                  render={({ field }) => (
                    <ContainerTypeSelect
                      id="container-type"
                      value={field.value ?? null}
                      onChange={field.onChange}
                      saved={entry?.container_type}
                    />
                  )}
                />
              </Field>
            )}
            {cargoType !== 'parcels' && (
              <Field label={cargoType === 'tank' ? t('حالة التانك') : t('حالة الحاوية')} error={errors.container_load?.message}>
                <ContainerLoadChoice value={watch('container_load') ?? null} onChange={(load) => setValue('container_load', load)} />
              </Field>
            )}
            <Field label={t('رقم البيان')} htmlFor="bayan-number" error={errors.bayan_number?.message}>
              <Input id="bayan-number" {...register('bayan_number')} dir="ltr" className="font-mono" autoComplete="off" />
            </Field>
            <OwnerFields
              ownerType={values.owner_type ?? 'client'}
              idNumber={values.driver_id_number ?? ''}
              control={control}
              register={register}
              setValue={setValue}
              errors={errors}
              idImage={idImageField}
            />
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-slate-800">{t('التخزين والتسعير')}</h2>
              <PricingModePicker value={mode} onChange={setMode} />
            </div>
            {mode === 'agreement' ? (
              <StorageTermsFields terms={terms} onChange={setTerms} enteredAt={enteredAt} showErrors={showTermErrors} />
            ) : (
              <TariffFields register={register} errors={errors} saved={entry} />
            )}
          </div>
        </div>

        <ExtraSections sections={extras} open={openExtra} onOpen={setOpenExtra} />

        <div className="flex flex-wrap items-center justify-end gap-3 rounded-b-2xl border-t border-slate-100 bg-white px-4 py-3 sm:sticky sm:bottom-0 sm:z-10 sm:px-6">
          <Link to={isEdit ? `/yard-entries/${entryId}` : '/yard-entries'} className="order-last w-full sm:order-none sm:me-auto sm:w-auto">
            <Button type="button" variant="outline" className="w-full sm:w-auto">
              {t('إلغاء')}
            </Button>
          </Link>
          {/* First in the DOM, so Enter in a field uses it. */}
          <Button type="submit" disabled={isPending || (!isEdit && !selectedYardId)} className="w-full sm:order-last sm:w-auto sm:min-w-36">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? t('حفظ التعديلات') : t('تسجيل الدخول')}
          </Button>
          {!isEdit && (
            <Button type="submit" name="next" variant="outline" disabled={isPending || !selectedYardId} className="w-full sm:w-auto">
              {t('تسجيل وإدخال التالي')}
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
