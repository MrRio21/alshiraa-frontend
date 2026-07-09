import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, ClipboardList, Truck, DollarSign, Package } from 'lucide-react'
import { useCreateYardEntry } from '../hooks/useCreateYardEntry'
import { useUpdateYardEntry } from '../hooks/useUpdateYardEntry'
import { useYardEntry } from '../hooks/useYardEntry'
import { yardEntrySchema, type YardEntryFormInput } from '../schemas/yardEntry.schema'
import type { CreateYardEntryInput, UpdateYardEntryInput } from '../types/yardEntry.type'
import { useYards } from '@/features/yards/hooks/useYards'
import { useYardSlots } from '@/features/yards/hooks/useYardSlots'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useClients } from '@/features/clients/hooks/useClients'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

interface FormSectionCardProps {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}

function FormSectionCard({ icon, title, children }: FormSectionCardProps) {
  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
        <span className="text-navy-700">{icon}</span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

const CREATE_DEFAULTS: YardEntryFormInput = {
  entry_reference_number: '',
  entry_type: 0,
  yard_slot_id: 0,
  client_id: 0,
  condition_status: 0,
  storage_type: 0,
  pricing_basis: 0,
  is_hazardous: false,
  is_refrigerated: false,
  needs_special_handling: false,
}

function numField(setValueAs: (v: string) => number | null) {
  return { setValueAs }
}

const toOptionalInt = (v: string) =>
  v === '' || v === null ? null : Number(v)

const toRequiredInt = (v: string) =>
  v === '' || Number.isNaN(Number(v)) ? 0 : Number(v)

export function YardEntryFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const entryId = id ? parseInt(id, 10) : 0

  const { data: entry, isLoading: isLoadingEntry } = useYardEntry(isEdit ? entryId : undefined)
  const { mutate: createEntry, isPending: isCreating } = useCreateYardEntry()
  const { mutate: updateEntry, isPending: isUpdating } = useUpdateYardEntry()
  const isPending = isCreating || isUpdating

  const { data: yardsData } = useYards({ per_page: 200 })
  const yards = getPaginatedItems(yardsData)

  const [selectedYardId, setSelectedYardId] = useState<number>(0)
  const { data: slotsData } = useYardSlots(selectedYardId, { per_page: 200, status: '0' })
  const emptySlots = getPaginatedItems(slotsData)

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
        entry_reference_number: entry.entry_reference_number,
        entry_type: entry.entry_type,
        yard_slot_id: entry.yard_slot_id,
        client_id: entry.client_id,
        goods_description: entry.goods_description ?? '',
        inspection_notes: entry.inspection_notes ?? '',
        special_instructions: entry.special_instructions ?? '',
        weight_kg: entry.weight_kg,
        volume_cbm: entry.volume_cbm,
        packages_count: entry.packages_count,
        seal_number: entry.seal_number ?? '',
        driver_name: entry.driver_name ?? '',
        driver_phone: entry.driver_phone ?? '',
        vehicle_plate: entry.vehicle_plate ?? '',
        transport_notice_number: entry.transport_notice_number ?? '',
        scanned_by_device: entry.scanned_by_device ?? '',
        condition_status: entry.condition_status,
        storage_type: entry.storage_type,
        pricing_basis: entry.pricing_basis,
        price: entry.price,
        grace_period_hours: entry.grace_period_hours,
        is_hazardous: entry.is_hazardous,
        is_refrigerated: entry.is_refrigerated,
        needs_special_handling: entry.needs_special_handling,
        entry_date: entry.entry_date?.slice(0, 16),
      })
    }
  }, [entry, reset])

  const onSubmit = (data: YardEntryFormInput) => {
    const clean = (v: string | null | undefined) => v || null

    if (isEdit) {
      const payload: UpdateYardEntryInput = {
        entry_reference_number: data.entry_reference_number,
        entry_type: data.entry_type as UpdateYardEntryInput['entry_type'],
        client_id: data.client_id,
        goods_description: clean(data.goods_description),
        inspection_notes: clean(data.inspection_notes),
        special_instructions: clean(data.special_instructions),
        weight_kg: data.weight_kg ?? null,
        volume_cbm: data.volume_cbm ?? null,
        packages_count: data.packages_count ?? null,
        seal_number: clean(data.seal_number),
        driver_name: clean(data.driver_name),
        driver_phone: clean(data.driver_phone),
        vehicle_plate: clean(data.vehicle_plate),
        transport_notice_number: clean(data.transport_notice_number),
        scanned_by_device: clean(data.scanned_by_device),
        condition_status: data.condition_status as UpdateYardEntryInput['condition_status'],
        storage_type: data.storage_type as UpdateYardEntryInput['storage_type'],
        pricing_basis: data.pricing_basis as UpdateYardEntryInput['pricing_basis'],
        price: data.price ?? null,
        grace_period_hours: data.grace_period_hours ?? null,
        is_hazardous: data.is_hazardous,
        is_refrigerated: data.is_refrigerated,
        needs_special_handling: data.needs_special_handling,
        entry_date: data.entry_date || undefined,
      }
      updateEntry(
        { id: entryId, data: payload },
        { onSuccess: () => navigate(`/yard-entries/${entryId}`) },
      )
    } else {
      const payload: CreateYardEntryInput = {
        entry_reference_number: data.entry_reference_number,
        entry_type: data.entry_type as CreateYardEntryInput['entry_type'],
        yard_slot_id: data.yard_slot_id,
        client_id: data.client_id,
        goods_description: clean(data.goods_description),
        inspection_notes: clean(data.inspection_notes),
        special_instructions: clean(data.special_instructions),
        weight_kg: data.weight_kg ?? null,
        volume_cbm: data.volume_cbm ?? null,
        packages_count: data.packages_count ?? null,
        seal_number: clean(data.seal_number),
        driver_name: clean(data.driver_name),
        driver_phone: clean(data.driver_phone),
        vehicle_plate: clean(data.vehicle_plate),
        transport_notice_number: clean(data.transport_notice_number),
        scanned_by_device: clean(data.scanned_by_device),
        condition_status: data.condition_status as CreateYardEntryInput['condition_status'],
        storage_type: data.storage_type as CreateYardEntryInput['storage_type'],
        pricing_basis: data.pricing_basis as CreateYardEntryInput['pricing_basis'],
        price: data.price ?? null,
        grace_period_hours: data.grace_period_hours ?? null,
        is_hazardous: data.is_hazardous,
        is_refrigerated: data.is_refrigerated,
        needs_special_handling: data.needs_special_handling,
        entry_date: data.entry_date || undefined,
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
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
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
            {isEdit ? `تعديل: ${entry?.entry_reference_number}` : 'تسجيل دخول جديد (Check-in)'}
          </h1>
        </div>
        <Link to="/yard-entries">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Basic info */}
        <FormSectionCard icon={<ClipboardList className="h-5 w-5" />} title="البيانات الأساسية">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                رقم المرجع <span className="text-red-500">*</span>
              </Label>
              <Input
                {...register('entry_reference_number')}
                placeholder="ENTRY-2026-001"
                dir="ltr"
              />
              {errors.entry_reference_number && (
                <p className="text-sm text-red-500">{errors.entry_reference_number.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>
                نوع البضاعة <span className="text-red-500">*</span>
              </Label>
              <select
                {...register('entry_type', { setValueAs: toRequiredInt })}
                className={selectClassName}
              >
                <option value="0">حاوية</option>
                <option value="1">بضاعة</option>
                <option value="2">مركبة</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label>
                العميل <span className="text-red-500">*</span>
              </Label>
              <select
                {...register('client_id', { setValueAs: toRequiredInt })}
                className={selectClassName}
              >
                <option value="">— اختر العميل —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ar || c.name}
                  </option>
                ))}
              </select>
              {errors.client_id && (
                <p className="text-sm text-red-500">{errors.client_id.message}</p>
              )}
            </div>

            {!isEdit && (
              <>
                <div className="space-y-2">
                  <Label>الساحة</Label>
                  <select
                    className={selectClassName}
                    value={selectedYardId}
                    onChange={(e) => {
                      setSelectedYardId(Number(e.target.value))
                      setValue('yard_slot_id', 0)
                    }}
                  >
                    <option value="0">— اختر الساحة —</option>
                    {yards.map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name_ar}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>
                    الموقع (فارغ فقط) <span className="text-red-500">*</span>
                  </Label>
                  <select
                    {...register('yard_slot_id', { setValueAs: toRequiredInt })}
                    className={selectClassName}
                    disabled={selectedYardId === 0}
                  >
                    <option value="">— اختر الموقع —</option>
                    {emptySlots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.slot_number}
                        {s.zone ? ` — Zone ${s.zone}` : ''}
                      </option>
                    ))}
                  </select>
                  {errors.yard_slot_id && (
                    <p className="text-sm text-red-500">{errors.yard_slot_id.message}</p>
                  )}
                  {selectedYardId > 0 && emptySlots.length === 0 && (
                    <p className="text-sm text-amber-600">لا توجد مواقع فارغة في هذه الساحة</p>
                  )}
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label>تاريخ الدخول</Label>
              <Input type="datetime-local" {...register('entry_date')} dir="ltr" />
            </div>
          </div>
        </FormSectionCard>

        {/* Cargo info */}
        <FormSectionCard icon={<Package className="h-5 w-5" />} title="بيانات البضاعة">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label>وصف البضاعة</Label>
              <textarea
                {...register('goods_description')}
                rows={2}
                className="w-full border rounded-md px-3 py-2 text-sm resize-none"
                placeholder="وصف مختصر للبضاعة..."
              />
            </div>
            <div className="space-y-2">
              <Label>الوزن (كجم)</Label>
              <Input
                type="number"
                step="0.01"
                {...register('weight_kg', numField(toOptionalInt))}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>الحجم (م³)</Label>
              <Input
                type="number"
                step="0.01"
                {...register('volume_cbm', numField(toOptionalInt))}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>عدد الطرود</Label>
              <Input
                type="number"
                min={0}
                {...register('packages_count', numField(toOptionalInt))}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label>رقم الختم (Seal)</Label>
              <Input {...register('seal_number')} placeholder="SEAL-0000" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>حالة البضاعة عند الاستلام</Label>
              <select
                {...register('condition_status', { setValueAs: toRequiredInt })}
                className={selectClassName}
              >
                <option value="0">سليم</option>
                <option value="1">تالف</option>
                <option value="2">تلف جزئي</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>ملاحظات الفحص</Label>
              <Input {...register('inspection_notes')} placeholder="ملاحظات عند الاستلام" />
            </div>
            <div className="space-y-2">
              <Label>تعليمات خاصة</Label>
              <Input {...register('special_instructions')} placeholder="تعليمات التخزين..." />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label className="text-sm font-medium text-slate-700">خصائص إضافية</Label>
              <div className="flex flex-wrap gap-4 mt-1">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" {...register('is_hazardous')} className="rounded" />
                  <span>مواد خطرة</span>
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" {...register('is_refrigerated')} className="rounded" />
                  <span>تبريد مطلوب</span>
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    {...register('needs_special_handling')}
                    className="rounded"
                  />
                  <span>معالجة خاصة</span>
                </label>
              </div>
            </div>
          </div>
        </FormSectionCard>

        {/* Driver / vehicle info */}
        <FormSectionCard icon={<Truck className="h-5 w-5" />} title="بيانات السائق والمركبة">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>اسم السائق</Label>
              <Input {...register('driver_name')} placeholder="اسم السائق" />
            </div>
            <div className="space-y-2">
              <Label>رقم هاتف السائق</Label>
              <Input {...register('driver_phone')} placeholder="05xxxxxxxx" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>رقم لوحة المركبة</Label>
              <Input {...register('vehicle_plate')} placeholder="ABC-1234" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>رقم إشعار النقل</Label>
              <Input
                {...register('transport_notice_number')}
                placeholder="TN-2026-001"
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>جهاز المسح</Label>
              <Input {...register('scanned_by_device')} placeholder="DEVICE-001" dir="ltr" />
            </div>
          </div>
        </FormSectionCard>

        {/* Pricing info */}
        <FormSectionCard icon={<DollarSign className="h-5 w-5" />} title="بيانات التسعير">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>نوع التخزين</Label>
              <select
                {...register('storage_type', { setValueAs: toRequiredInt })}
                className={selectClassName}
              >
                <option value="0">مدفوع</option>
                <option value="1">مجاني</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>أساس التسعير</Label>
              <select
                {...register('pricing_basis', { setValueAs: toRequiredInt })}
                className={selectClassName}
              >
                <option value="0">يومي</option>
                <option value="1">ساعي</option>
                <option value="2">مقطوع (Flat)</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>السعر</Label>
              <Input
                type="number"
                step="0.01"
                {...register('price', numField(toOptionalInt))}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>فترة السماح (ساعات)</Label>
              <Input
                type="number"
                min={0}
                {...register('grace_period_hours', numField(toOptionalInt))}
                placeholder="0"
              />
            </div>
          </div>
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/yard-entries">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            {isEdit ? 'حفظ التعديلات' : 'تسجيل الدخول'}
          </Button>
        </div>
      </form>
    </div>
  )
}
