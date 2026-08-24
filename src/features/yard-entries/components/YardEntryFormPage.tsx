import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, ClipboardList } from 'lucide-react'
import { useCreateYardEntry, useUpdateYardEntry, useYardEntry } from '../hooks/useYardEntries'
import { yardEntrySchema, type YardEntryFormInput } from '../schemas/yardEntry.schema'
import type { CreateYardEntryInput, UpdateYardEntryInput, YardEntryType } from '../types/yardEntry.type'
import { ENTRY_TYPES, ENTRY_TYPE_LABELS } from '../types/yardEntry.type'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { useYardSlots } from '@/features/yards/hooks/useYardSlots'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useClients } from '@/features/clients/hooks/useClients'
import { ShipmentSelect } from '@/features/transport/components/shared/ShipmentSelect'
import { ShipmentContainerSelect } from './ShipmentContainerSelect'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const CREATE_DEFAULTS: YardEntryFormInput = {
  entry_number: '',
  entry_type: 'standalone',
  yard_slot_id: undefined,
  client_id: null,
  free_days: 0,
}

export function YardEntryFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const entryId = id ? parseInt(id, 10) : 0

  const { data: entry, isLoading: isLoadingEntry } = useYardEntry(isEdit ? entryId : undefined)
  const { mutate: createEntry, isPending: isCreating } = useCreateYardEntry()
  const { mutate: updateEntry, isPending: isUpdating } = useUpdateYardEntry()
  const isPending = isCreating || isUpdating

  const [selectedYardId, setSelectedYardId] = useState<number | null>(null)
  const [shipmentId, setShipmentId] = useState<number | null>(null)
  const [shipmentContainerId, setShipmentContainerId] = useState<number | null>(null)

  const { data: slotsData } = useYardSlots(
    selectedYardId ?? 0,
    { per_page: 200, status: 'available' },
    !isEdit && selectedYardId != null
  )
  const availableSlots = getPaginatedItems(slotsData)

  const { data: clientsData } = useClients({ per_page: 200 })
  const clients = getPaginatedItems(clientsData)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<YardEntryFormInput>({
    resolver: zodResolver(yardEntrySchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (entry) {
      reset({
        entry_number: entry.entry_number,
        entry_type: entry.entry_type,
        client_id: entry.client_id,
        shipment_id: entry.shipment_id,
        shipment_container_id: entry.shipment_container_id,
        item_description: entry.item_description ?? '',
        condition_on_entry: entry.condition_on_entry ?? '',
        notes: entry.notes ?? '',
        free_days: entry.free_days,
        entered_at: entry.entered_at?.slice(0, 16),
      })
      setShipmentId(entry.shipment_id)
      setShipmentContainerId(entry.shipment_container_id)
      if (entry.yard_id) setSelectedYardId(entry.yard_id)
    }
  }, [entry, reset])

  const onSubmit = (data: YardEntryFormInput) => {
    const clean = (v: string | null | undefined) => v || null

    if (isEdit) {
      const payload: UpdateYardEntryInput = {
        client_id: data.client_id,
        shipment_id: shipmentId,
        shipment_container_id: shipmentContainerId,
        item_description: clean(data.item_description),
        condition_on_entry: clean(data.condition_on_entry),
        notes: clean(data.notes),
        entry_type: data.entry_type as YardEntryType,
        entered_at: data.entered_at || undefined,
        expected_exit_at: data.expected_exit_at || null,
        free_days: data.free_days,
      }
      updateEntry(
        { id: entryId, data: payload },
        { onSuccess: () => navigate(`/yard-entries/${entryId}`) },
      )
    } else {
      if (!selectedYardId) return
      const payload: CreateYardEntryInput = {
        entry_number: data.entry_number,
        yard_id: selectedYardId,
        yard_slot_id: data.yard_slot_id ?? null,
        entry_type: data.entry_type as YardEntryType,
        client_id: data.client_id,
        shipment_id: shipmentId,
        shipment_container_id: shipmentContainerId,
        item_description: clean(data.item_description),
        condition_on_entry: clean(data.condition_on_entry),
        notes: clean(data.notes),
        entered_at: data.entered_at || undefined,
        free_days: data.free_days,
      }
      createEntry(payload, { onSuccess: (created) => navigate(`/yard-entries/${created.id}`) })
    }
  }

  if (isEdit && isLoadingEntry) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yard-entries" className="hover:text-navy-700 transition-colors">
              سجلات الدخول
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? 'تعديل سجل' : 'تسجيل دخول جديد'}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${entry?.entry_number}` : 'تسجيل دخول جديد (Check-in)'}
          </h1>
        </div>
        <Link to="/yard-entries">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="card overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">بيانات السجل</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                رقم السجل <span className="text-red-500">*</span>
              </Label>
              <Input
                {...register('entry_number')}
                placeholder="ENTRY-2026-001"
                dir="ltr"
                disabled={isEdit}
              />
              {errors.entry_number && (
                <p className="text-sm text-red-500">{errors.entry_number.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>نوع السجل</Label>
              <select {...register('entry_type')} className={selectClassName}>
                {ENTRY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {ENTRY_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>

            {!isEdit && (
              <>
                <div className="space-y-2">
                  <Label>
                    الساحة <span className="text-red-500">*</span>
                  </Label>
                  <YardSelect
                    value={selectedYardId}
                    allowEmpty
                    onChange={(yardId) => {
                      setSelectedYardId(yardId)
                      setValue('yard_slot_id', undefined)
                    }}
                    className={selectClassName}
                  />
                </div>

                <div className="space-y-2">
                  <Label>الموقع (متاح فقط)</Label>
                  <select
                    {...register('yard_slot_id', {
                      setValueAs: (v) => (v === '' ? undefined : Number(v)),
                    })}
                    className={selectClassName}
                    disabled={!selectedYardId}
                  >
                    <option value="">— اختر الموقع —</option>
                    {availableSlots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.slot_code}
                      </option>
                    ))}
                  </select>
                  {selectedYardId != null && availableSlots.length === 0 && (
                    <p className="text-sm text-amber-600">لا توجد مواقع متاحة في هذه الساحة</p>
                  )}
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label>العميل</Label>
              <select
                {...register('client_id', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
                className={selectClassName}
              >
                <option value="">— اختر العميل —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ar || c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>الشحنة (اختياري)</Label>
              <ShipmentSelect
                value={shipmentId}
                onChange={(id) => {
                  setShipmentId(id)
                  setValue('shipment_id', id)
                  setShipmentContainerId(null)
                  setValue('shipment_container_id', null)
                }}
                onShipmentSelected={(shipment) => {
                  if (shipment.client_id) {
                    setValue('client_id', shipment.client_id, { shouldValidate: true })
                  }
                }}
              />
            </div>

            {shipmentId != null && (
              <div className="space-y-2 md:col-span-2">
                <Label>حاوية الشحنة</Label>
                <ShipmentContainerSelect
                  shipmentId={shipmentId}
                  value={shipmentContainerId}
                  onChange={(containerId) => {
                    setShipmentContainerId(containerId)
                    setValue('shipment_container_id', containerId)
                  }}
                  className={selectClassName}
                />
              </div>
            )}

            <div className="space-y-2 md:col-span-2">
              <Label>وصف البضاعة</Label>
              <textarea
                {...register('item_description')}
                rows={2}
                className="w-full border rounded-md px-3 py-2 text-sm resize-none"
                placeholder="وصف مختصر للبضاعة..."
              />
            </div>

            <div className="space-y-2">
              <Label>حالة البضاعة عند الاستلام</Label>
              <Input {...register('condition_on_entry')} placeholder="سليم / تالف..." />
            </div>

            <div className="space-y-2">
              <Label>أيام مجانية</Label>
              <Input
                type="number"
                min={0}
                {...register('free_days', { setValueAs: (v) => Number(v) || 0 })}
              />
            </div>

            <div className="space-y-2">
              <Label>تاريخ الدخول</Label>
              <Input type="datetime-local" {...register('entered_at')} dir="ltr" />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>ملاحظات</Label>
              <textarea
                {...register('notes')}
                rows={2}
                className="w-full border rounded-md px-3 py-2 text-sm resize-none"
                placeholder="ملاحظات إضافية..."
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/yard-entries">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending || (!isEdit && !selectedYardId)} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            {isEdit ? 'حفظ التعديلات' : 'تسجيل الدخول'}
          </Button>
        </div>
      </form>
    </div>
  )
}
