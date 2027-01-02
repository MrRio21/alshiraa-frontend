import { Fragment, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  ClipboardList,
  Loader2,
  Plus,
  Trash2,
  Copy,
  LogIn,
  CheckCircle2,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { useCurrentYard } from '@/features/yards/hooks/useCurrentYard'
import { useYardMap } from '@/features/yards/hooks/useYardMap'
import { CARGO_TYPE_LABELS, type YardCargoType } from '@/features/yards/types/yardMap.type'
import { ContainerTypeSelect } from '@/features/yard-container-types/components/ContainerTypeSelect'
import { freePlaces } from '@/features/yards/utils/yardMap'
import { NumberInput } from '@/components/ui/number-input'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCreateYardEntryBatch } from '../hooks/useCreateYardEntryBatch'
import { useNextEntryNumber } from '../hooks/useYardEntries'
import {
  parseBatchRowErrors,
  type CreateYardEntryBatchInput,
} from '../types/yardEntryBatch.type'
import type { YardEntry } from '../types/yardEntry.type'
import { yardEntrySchema, type YardEntryFormInput } from '../schemas/yardEntry.schema'
import { autoPlaces } from '../utils/autoPlaces'
import { emptyRow, hasDetails, nextRowKey, rowPayload, type DraftRow } from '../utils/batchRow'
import { ENTRY_DEFAULTS, entryPayload, extraOf, PERSON_FORM_FIELDS } from '../utils/entryForm'
import { previewEntryNumber } from '../utils/entryNumber'
import { EMPTY_TERMS, mergeTerms, termsComplete, termsPayload, type PricingMode, type StorageTerms } from '../utils/storageTerms'
import { BatchRowDetails } from './form/BatchRowDetails'
import { ChoiceGroup } from './form/ChoiceGroup'
import { ContainerLoadChoice } from './form/ContainerLoadChoice'
import { ExtraSections } from './form/ExtraSections'
import { entryExtraSections } from './form/entryExtraSections'
import { Field } from './form/Field'
import { OwnerFields } from './form/OwnerFields'
import { FormCard } from './form/FormCards'
import { PricingModePicker, StorageTermsFields } from './form/StorageTermsFields'
import { TariffFields } from './form/TariffFields'
import { t } from '@/i18n/t'

const selectClassName = 'input w-full'

const TERM_COLUMNS = [
  { key: 'days', label: 'المدة (يوم)', field: 'agreed_days' },
  { key: 'price', label: 'سعر المدة', field: 'agreed_price' },
  { key: 'extraRate', label: 'اليوم الإضافي', field: 'extra_day_rate' },
] as const

export function YardInboundPage() {
  const navigate = useNavigate()
  const { yard, hasChoice, choose } = useCurrentYard()
  const selectedYardId = yard?.id ?? 0
  const [rows, setRows] = useState<DraftRow[]>([emptyRow()])
  const [successBatch, setSuccessBatch] = useState<{
    reference: string
    entries: YardEntry[]
  } | null>(null)

  /** Rows take their places in this zone by themselves. */
  const [autoZoneId, setAutoZoneId] = useState<number | null>(null)
  const [openExtra, setOpenExtra] = useState<string | null>(null)
  const [idImage, setIdImage] = useState<File | null>(null)
  const [mode, setMode] = useState<PricingMode>('agreement')
  const [terms, setTerms] = useState<StorageTerms>(EMPTY_TERMS)
  const [showTermErrors, setShowTermErrors] = useState(false)

  const { data: map } = useYardMap(selectedYardId)

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm<YardEntryFormInput>({
    resolver: zodResolver(yardEntrySchema),
    defaultValues: ENTRY_DEFAULTS,
  })

  const values = watch()
  const cargoType = values.cargo_type ?? 'container'
  const idImageField = { file: idImage, saved: null, onPick: setIdImage, onRemove: () => setIdImage(null) }
  const isParcels = cargoType === 'parcels'
  const { data: nextNumber } = useNextEntryNumber(values.entered_at)

  const {
    mutate: createBatch,
    isPending,
    error: batchError,
  } = useCreateYardEntryBatch(selectedYardId || undefined)

  const rowErrors = parseBatchRowErrors(getValidationErrors(batchError))

  /** Rows sharing a slot stack in the order they are listed. */
  const takenBefore = (index: number) => {
    const taken: Record<number, number> = {}
    for (const row of rows.slice(0, index)) {
      if (row.yard_slot_id) taken[row.yard_slot_id] = (taken[row.yard_slot_id] ?? 0) + 1
    }
    return taken
  }
  const placeOf = (index: number) =>
    map ? freePlaces(map, takenBefore(index), takenBefore(rows.length)).find((free) => free.slotId === rows[index].yard_slot_id) : undefined
  // Counts every other row, so picking a slot never pushes a later row out of it.
  const placesFor = (index: number) => {
    if (!map) return []
    const taken = takenBefore(rows.length)
    const own = rows[index].yard_slot_id
    if (own) taken[own] -= 1
    const current = placeOf(index)
    return freePlaces(map, taken).map((free) => (current && free.slotId === current.slotId ? current : free))
  }
  const cargoColumn =
    cargoType === 'parcels' ? t('وصف الحمولة') : cargoType === 'tank' ? t('رقم التانك') : t('رقم الحاوية')

  const updateRow = (key: string, patch: Partial<DraftRow>) => {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  /** The place of one more row, when a zone fills by itself. */
  const nextAutoPlace = () =>
    map && autoZoneId !== null ? autoPlaces(map, autoZoneId, 1, takenBefore(rows.length))[0] : null

  const addRow = () => {
    const slotId = nextAutoPlace()
    setRows((prev) => [...prev, emptyRow(slotId)])
  }

  const fillZone = (zoneId: number | null) => {
    setAutoZoneId(zoneId)
    const slots = map && zoneId !== null ? autoPlaces(map, zoneId, rows.length) : []
    setRows((prev) => prev.map((row, index) => ({ ...row, yard_slot_id: slots[index] ?? null })))
  }

  const duplicateRow = (key: string) => {
    const slotId = nextAutoPlace()
    setRows((prev) => {
      const source = prev.find((row) => row.key === key)
      if (!source) return prev
      return [
        ...prev,
        {
          ...source,
          key: nextRowKey(),
          container_number: '',
          yard_slot_id: slotId,
        },
      ]
    })
  }

  /** An error in a closed group would not be seen. */
  const revealField = (field: string) => {
    const group = field === 'driver_id_image' ? 'driver' : extraOf(field, cargoType)
    if (group) setOpenExtra(group)
  }

  const onServerError = (error: unknown) => {
    const messages = getValidationErrors(error) ?? {}
    for (const [name, [message]] of Object.entries(messages)) {
      const field: string = PERSON_FORM_FIELDS[name] ?? name
      if (field in yardEntrySchema.shape) setError(field as keyof YardEntryFormInput, { message })
      revealField(field)
    }
    const inRows = Object.keys(parseBatchRowErrors(messages)).map(Number)
    if (inRows.length > 0) {
      toast.error(Object.entries(messages).find(([field]) => field.startsWith('entries.'))![1][0])
      setRows((prev) => prev.map((row, index) => (inRows.includes(index) ? { ...row, open: true } : row)))
    }
  }

  const onSubmit = (data: YardEntryFormInput) => {
    if (!selectedYardId) {
      toast.error(t('اختر الساحة أولاً'))
      return
    }
    if (rows.length === 0) {
      toast.error(t('أضف صفاً واحداً على الأقل'))
      return
    }

    if (mode === 'agreement' && !rows.every((row) => termsComplete(mergeTerms(terms, row.terms)))) {
      setShowTermErrors(true)
      toast.error(t('أكمل مدة الاتفاق وسعرها وسعر اليوم الإضافي'))
      return
    }
    if (rows.some((row, index) => row.yard_slot_id && !placeOf(index))) {
      toast.error(t('أحد الأماكن المختارة لم يعد متاحًا، اختر غيره'))
      return
    }

    // The agreement goes with each row, which may change part of it.
    const payload: CreateYardEntryBatchInput = {
      ...entryPayload(data, { mode, terms, idImage }),
      agreed_days: undefined,
      agreed_price: undefined,
      extra_day_rate: undefined,
      yard_id: selectedYardId,
      entries: rows.map((row, index) => ({
        yard_slot_id: row.yard_slot_id,
        slot_level: placeOf(index)?.level ?? null,
        ...rowPayload(row, isParcels),
        ...(mode === 'agreement'
          ? termsPayload(mergeTerms(terms, row.terms))
          : row.free_days !== '' && { free_days: Number(row.free_days) }),
      })),
    }

    createBatch(payload, {
      onSuccess: (created) => {
        setSuccessBatch({
          reference: data.external_reference || created[0]?.entry_number || t('دفعة'),
          entries: created,
        })
        setRows([emptyRow()])
      },
      onError: onServerError,
    })
  }

  if (successBatch) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
        <div className="card p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-800">{t('تم تسجيل دخول الدفعة')}</h1>
          <p className="text-slate-500 text-sm">
            {successBatch.reference} — {successBatch.entries.length}  {t('سجل')}
          </p>
          <ul className="mx-auto max-h-64 max-w-md divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 text-sm">
            {successBatch.entries.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 px-4 py-2">
                <Link to={`/yard-entries/${entry.id}`} className="font-mono font-semibold text-navy-700 hover:underline">
                  <bdi dir="ltr">{entry.entry_number}</bdi>
                </Link>
                <span className="truncate text-slate-500">
                  <bdi>{entry.container_number || entry.item_description || '—'}</bdi>
                </span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
            <Button onClick={() => navigate('/yard-entries')}>{t('سجلات الدخول')}</Button>
            <Button
              variant="outline"
              onClick={() => {
                setSuccessBatch(null)
                reset(ENTRY_DEFAULTS)
                setIdImage(null)
                setOpenExtra(null)
                setAutoZoneId(null)
                setRows([emptyRow()])
              }}
            >
              
              {t('دفعة جديدة')}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yard-entries" className="hover:text-navy-700 transition-colors">
              
              {t('سجلات الدخول')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{t('دخول دفعة')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{t('تسجيل دخول دفعة')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('أضف صفوفاً متعددة في عملية واحدة')}</p>
        </div>
        <Link to="/yard-entries" className="shrink-0">
          <Button variant="outline" className="w-full sm:w-auto">{t('العودة')}</Button>
        </Link>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit, (invalid) => {
          const [field, error] = Object.entries(invalid)[0] ?? []
          if (field) revealField(field)
          toast.error(error?.message ?? t('بيانات غير صالحة'))
        })}
        className="space-y-5"
      >
        <section className="card">
          <div className="flex items-center gap-2 rounded-t-2xl border-b border-slate-100 bg-slate-50 px-4 py-4 sm:px-6">
            <ClipboardList className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">{t('البيانات المشتركة')}</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
            {hasChoice && (
              <Field label={t('الساحة')} htmlFor="batch-yard" required>
                <YardSelect
                  id="batch-yard"
                  value={yard?.id ?? null}
                  onChange={(id) => {
                    if (id === null) return
                    choose(id)
                    setAutoZoneId(null)
                    setRows((prev) => prev.map((row) => ({ ...row, yard_slot_id: null })))
                  }}
                  className={selectClassName}
                />
              </Field>
            )}
            <Field label={t('رقم البيان')} htmlFor="batch-bayan" error={errors.bayan_number?.message}>
              <Input id="batch-bayan" {...register('bayan_number')} dir="ltr" className="font-mono" autoComplete="off" />
            </Field>
            <Field label={t('مرجع الدفعة')} htmlFor="batch-reference" error={errors.external_reference?.message}>
              <Input id="batch-reference" {...register('external_reference')} placeholder={t('اختياري')} dir="ltr" />
            </Field>
            <Field label={t('وقت الدخول')} htmlFor="batch-entered-at" error={errors.entered_at?.message}>
              <Input id="batch-entered-at" type="datetime-local" {...register('entered_at')} dir="ltr" />
              <p className="text-xs text-slate-500">{t('اتركه فارغًا لتسجيل الوقت الحالي')}</p>
            </Field>
            <Field label={t('النوع')}>
              <ChoiceGroup<YardCargoType>
                label={t('النوع')}
                value={cargoType}
                onChange={(value) => setValue('cargo_type', value)}
                options={(['container', 'parcels', 'tank'] as const).map((value) => ({
                  value,
                  label: t(CARGO_TYPE_LABELS[value]),
                }))}
              />
            </Field>
            {cargoType === 'container' && (
              <Field label={t('نوع الحاوية')} htmlFor="batch-container-type" error={errors.container_type_id?.message}>
                <Controller
                  name="container_type_id"
                  control={control}
                  render={({ field }) => (
                    <ContainerTypeSelect id="batch-container-type" value={field.value ?? null} onChange={field.onChange} />
                  )}
                />
              </Field>
            )}
            {!isParcels && (
              <Field label={cargoType === 'tank' ? t('حالة التانك') : t('حالة الحاوية')} error={errors.container_load?.message}>
                <ContainerLoadChoice value={values.container_load ?? null} onChange={(load) => setValue('container_load', load)} />
              </Field>
            )}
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
          <ExtraSections
            sections={entryExtraSections({
              register,
              errors,
              values,
              idImage: idImageField,
              perEntry: false,
            })}
            open={openExtra}
            onOpen={setOpenExtra}
          />
        </section>

        <FormCard icon={<Wallet className="h-5 w-5" />} title={t('التخزين والتسعير')}>
          <PricingModePicker value={mode} onChange={setMode} />
          <div className="mt-5">
            {mode === 'agreement' ? (
              <StorageTermsFields terms={terms} onChange={setTerms} enteredAt={values.entered_at} showErrors={showTermErrors} />
            ) : (
              <TariffFields register={register} errors={errors} />
            )}
          </div>
        </FormCard>

        <FormCard icon={<Plus className="h-5 w-5" />} title={t('صفوف الدخول')}>
          {map && map.zones.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <label htmlFor="batch-zone" className="text-sm font-medium">{t('توزيع تلقائي على منطقة')}</label>
              <select
                id="batch-zone"
                className="input w-full sm:w-72"
                value={autoZoneId ?? ''}
                onChange={(e) => fillZone(Number(e.target.value) || null)}
              >
                <option value="">{t('— اختيار الأماكن يدويًا —')}</option>
                {map.zones.map((zone) => (
                  <option key={zone.id} value={zone.id} disabled={zone.summary.available === 0}>
                    {t('{{zone}} (الفاضي: {{count}})', { zone: `${zone.code} — ${zone.name_ar}`, count: zone.summary.available })}
                  </option>
                ))}
              </select>
              {autoZoneId !== null && rows.some((row) => row.yard_slot_id === null) && (
                <p role="alert" className="text-sm text-amber-600">{t('المنطقة لا تكفي كل الصفوف، اختر أماكن الباقي')}</p>
              )}
            </div>
          )}

          {map && freePlaces(map).length === 0 && (
            <p className="text-sm text-amber-600 mb-3">{t('لا توجد مواقع متاحة حالياً — يمكن الإرسال بدون موقع')}</p>
          )}

          {mode === 'agreement' && (
            <p className="mb-3 text-sm text-slate-500">{t('اترك المدة والأسعار فارغة لتطبيق الاتفاق المشترك، أو اكتب المختلف لأي صف.')}</p>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">{t('كود الدخول')}</th>
                  <th className="table-header-cell">{cargoColumn}</th>
                  <th className="table-header-cell">{t('المكان')}</th>
                  {mode === 'agreement' ? (
                    TERM_COLUMNS.map(({ key, label }) => (
                      <th key={key} className="table-header-cell">{t(label)}</th>
                    ))
                  ) : (
                    <th className="table-header-cell">{t('أيام مجانية')}</th>
                  )}
                  <th className="table-header-cell w-24" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const errs = rowErrors[index]
                  return (
                    <Fragment key={row.key}>
                    <tr className="table-row align-top">
                      <td className="table-cell">
                        <div className="flex min-h-10 items-center">
                          {nextNumber ? (
                            <bdi dir="ltr" className="font-mono font-semibold text-navy-700">
                              {previewEntryNumber(nextNumber, placeOf(index)?.label, index)}
                            </bdi>
                          ) : (
                            <span className="text-slate-400">{t('تلقائي')}</span>
                          )}
                        </div>
                      </td>
                      <td className="table-cell">
                        {cargoType === 'parcels' ? (
                          <Input
                            value={row.item_description}
                            aria-label={cargoColumn}
                            className="min-w-36"
                            onChange={(e) => updateRow(row.key, { item_description: e.target.value })}
                          />
                        ) : (
                          <Input
                            value={row.container_number}
                            aria-label={cargoColumn}
                            dir="ltr"
                            maxLength={50}
                            className="min-w-36 font-mono"
                            onChange={(e) => updateRow(row.key, { container_number: e.target.value })}
                          />
                        )}
                      </td>
                      <td className="table-cell">
                        <select
                          className={`${selectClassName} min-w-40 ${errs?.yard_slot_id || errs?.slot_level ? 'border-red-400' : ''}`}
                          aria-label={t('المكان')}
                          value={placeOf(index)?.slotId ?? 0}
                          onChange={(e) => updateRow(row.key, { yard_slot_id: Number(e.target.value) || null })}
                          disabled={!map}
                        >
                          <option value="0">{t('— بدون مكان —')}</option>
                          {placesFor(index).map((free) => (
                            <option key={free.slotId} value={free.slotId}>
                              {free.label}
                            </option>
                          ))}
                        </select>
                        {(errs?.yard_slot_id || errs?.slot_level) && (
                          <p className="mt-1 text-xs text-red-500">{errs.yard_slot_id ?? errs.slot_level}</p>
                        )}
                      </td>
                      {mode === 'agreement' ? (
                        TERM_COLUMNS.map(({ key, label, field }) => (
                          <td key={key} className="table-cell">
                            <NumberInput
                              value={row.terms[key]}
                              placeholder={terms[key]}
                              allowDecimal={key !== 'days'}
                              aria-label={t(label)}
                              className="min-w-20"
                              onValueChange={(value) => updateRow(row.key, { terms: { ...row.terms, [key]: value } })}
                            />
                            {errs?.[field] && <p className="mt-1 text-xs text-red-500">{errs[field]}</p>}
                          </td>
                        ))
                      ) : (
                        <td className="table-cell">
                          <Input
                            type="number"
                            min={0}
                            value={row.free_days}
                            placeholder={String(values.free_days ?? 0)}
                            aria-label={t('أيام مجانية')}
                            className="min-w-20"
                            onChange={(e) => updateRow(row.key, { free_days: e.target.value })}
                          />
                        </td>
                      )}
                      <td className="table-cell">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateRow(row.key, { open: !row.open })}
                            aria-expanded={row.open}
                            className="relative p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                            title={t('تفاصيل الصف')}
                          >
                            <SlidersHorizontal className="h-4 w-4" />
                            {hasDetails(row, isParcels) && (
                              <span className="absolute end-0.5 top-0.5 h-2 w-2 rounded-full bg-brand-green" role="img" aria-label={t('به بيانات')} />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateRow(row.key)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                            title={t('نسخ الصف')}
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRows((prev) => prev.filter((item) => item.key !== row.key))}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                            title={t('حذف الصف')}
                            disabled={rows.length === 1}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {row.open && (
                      <tr className="border-b border-slate-100 bg-slate-50">
                        <td colSpan={mode === 'agreement' ? 7 : 5} className="p-4">
                          <BatchRowDetails
                            id={row.key}
                            isParcels={isParcels}
                            details={row}
                            errors={errs}
                            onChange={(patch) => updateRow(row.key, patch)}
                          />
                        </td>
                      </tr>
                    )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          <button type="button" onClick={addRow} className="btn-secondary btn-sm mt-3">
            <Plus className="h-4 w-4" />
            
            {t('إضافة صف')}
          </button>
        </FormCard>

        <div className="flex flex-wrap items-center justify-end gap-3 pb-8">
          <Link to="/yard-entries" className="w-full sm:w-auto">
            <Button type="button" variant="outline" className="w-full sm:w-auto">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="w-full min-w-0 sm:w-auto sm:min-w-[180px]">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin ms-2" /> : <LogIn className="h-4 w-4 ms-2" />}
            
            {t('تسجيل دخول الدفعة')}
          </Button>
        </div>
      </form>
    </div>
  )
}
