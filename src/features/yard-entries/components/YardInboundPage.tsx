import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  ClipboardList,
  Truck,
  Loader2,
  Plus,
  Trash2,
  Printer,
  LogIn,
  Wand2,
  CheckCircle2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useYards } from '@/features/yards/hooks/useYards'
import { useYardSlots } from '@/features/yards/hooks/useYardSlots'
import { useClients } from '@/features/clients/hooks/useClients'
import { useYardServiceRates } from '@/features/yard-service-rates/hooks/useYardServiceRates'
import { SERVICE_KEY } from '@/features/yard-service-rates/types/yardServiceRate.type'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePrintReceiptStore } from '@/store/printReceiptStore'
import { useCreateYardEntryBatch } from '../hooks/useCreateYardEntryBatch'
import {
  yardInboundBatchSchema,
  type YardInboundBatchFormInput,
} from '../schemas/yardInboundBatch.schema'
import {
  parseBatchRowErrors,
  type CreateYardEntryBatchInput,
} from '../types/yardEntryBatch.type'
import { getEntrySlot, type YardEntry } from '../types/yardEntry.type'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

interface DraftPalletRow {
  key: string
  entry_reference_number: string
  yard_slot_id: number
  packages_count: number
  price: number | null
  condition_status: 0 | 1 | 2
}

function FormSectionCard({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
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

let rowKeySeq = 0
const nextRowKey = () => `row-${++rowKeySeq}-${Date.now()}`

export function YardInboundPage() {
  const navigate = useNavigate()
  const openReceipt = usePrintReceiptStore((s) => s.openReceipt)

  const [selectedYardId, setSelectedYardId] = useState(0)
  const [zone, setZone] = useState('')
  const [palletCount, setPalletCount] = useState(1)
  const [totalPackages, setTotalPackages] = useState(0)
  const [rows, setRows] = useState<DraftPalletRow[]>([])
  const [successBatch, setSuccessBatch] = useState<{
    reference: string
    entries: YardEntry[]
    clientName: string
    driverName?: string | null
    driverPhone?: string | null
    vehiclePlate?: string | null
    goodsDescription?: string | null
  } | null>(null)

  const { data: yardsData } = useYards({ per_page: 200 })
  const yards = getPaginatedItems(yardsData)

  const { data: slotsData } = useYardSlots(selectedYardId, { per_page: 200, status: '0' })
  const emptySlots = getPaginatedItems(slotsData)

  const zones = useMemo(() => {
    const set = new Set<string>()
    for (const s of emptySlots) {
      if (s.zone) set.add(s.zone)
    }
    return Array.from(set).sort()
  }, [emptySlots])

  const { data: clientsData } = useClients({ per_page: 200 })
  const clients = getPaginatedItems(clientsData)

  const { data: ratesData } = useYardServiceRates({ per_page: 200 })
  const rates = getPaginatedItems(ratesData)
  const dailyStorageRate = rates.find((r) => r.service_key === SERVICE_KEY.DAILY_STORAGE)

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<YardInboundBatchFormInput>({
    resolver: zodResolver(yardInboundBatchSchema),
    defaultValues: {
      client_id: 0,
      batch_reference: '',
      entry_type: 1,
      is_hazardous: false,
      is_refrigerated: false,
    },
  })

  const batchReference = watch('batch_reference')

  const {
    mutate: createBatch,
    isPending,
    error: batchError,
  } = useCreateYardEntryBatch(selectedYardId || undefined)

  const rowErrors = useMemo(
    () => parseBatchRowErrors(getValidationErrors(batchError)),
    [batchError]
  )

  const selectedSlotIds = new Set(rows.map((r) => r.yard_slot_id).filter((id) => id > 0))

  const availableSlotsFor = (currentSlotId: number) =>
    emptySlots.filter((s) => {
      if (zone && s.zone !== zone) return false
      if (s.id === currentSlotId) return true
      return !selectedSlotIds.has(s.id)
    })

  const handleGenerate = () => {
    if (!selectedYardId) {
      toast.error('اختر الساحة أولاً')
      return
    }
    if (palletCount <= 0) {
      toast.error('عدد الطلبيات يجب أن يكون أكبر من صفر')
      return
    }
    const zoneSlots = emptySlots.filter((s) => !zone || s.zone === zone)
    if (zoneSlots.length < palletCount) {
      toast.error(`لا يوجد سوى ${zoneSlots.length} موقع فارغ في هذه المنطقة`)
    }

    const basePackages = Math.floor(totalPackages / palletCount)
    const remainder = totalPackages % palletCount
    const defaultPrice = dailyStorageRate?.amount ?? 0
    const refPrefix = batchReference || 'REF'
    const zoneLabel = zone || 'A'

    const generated: DraftPalletRow[] = Array.from({ length: palletCount }, (_, i) => ({
      key: nextRowKey(),
      entry_reference_number: `${refPrefix}-${zoneLabel}-${i + 1}`,
      yard_slot_id: zoneSlots[i]?.id ?? 0,
      packages_count: basePackages + (i < remainder ? 1 : 0),
      price: defaultPrice,
      condition_status: 0,
    }))
    setRows(generated)
  }

  const updateRow = (key: string, patch: Partial<DraftPalletRow>) => {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  const removeRow = (key: string) => {
    setRows((prev) => prev.filter((r) => r.key !== key))
  }

  const addManualRow = () => {
    setRows((prev) => [
      ...prev,
      {
        key: nextRowKey(),
        entry_reference_number: `${batchReference || 'REF'}-${zone || 'A'}-${prev.length + 1}`,
        yard_slot_id: 0,
        packages_count: 0,
        price: dailyStorageRate?.amount ?? 0,
        condition_status: 0,
      },
    ])
  }

  const onSubmit = (data: YardInboundBatchFormInput) => {
    if (rows.length === 0) {
      toast.error('يجب توليد الطلبيات (Pallets) أولاً')
      return
    }
    const seen = new Set<string>()
    for (const row of rows) {
      if (!row.entry_reference_number.trim()) {
        toast.error('يوجد صف بدون رقم مرجع')
        return
      }
      if (seen.has(row.entry_reference_number)) {
        toast.error(`رقم المرجع "${row.entry_reference_number}" مكرر`)
        return
      }
      seen.add(row.entry_reference_number)
      if (!row.yard_slot_id) {
        toast.error('يجب اختيار موقع فارغ لكل طلبية')
        return
      }
    }

    const payload: CreateYardEntryBatchInput = {
      batch_reference: data.batch_reference,
      client_id: data.client_id,
      driver_name: data.driver_name || null,
      driver_phone: data.driver_phone || null,
      vehicle_plate: data.vehicle_plate || null,
      is_hazardous: data.is_hazardous,
      is_refrigerated: data.is_refrigerated,
      goods_description: data.goods_description || null,
      entries: rows.map((r) => ({
        entry_reference_number: r.entry_reference_number,
        yard_slot_id: r.yard_slot_id,
        entry_type: data.entry_type as CreateYardEntryBatchInput['entries'][number]['entry_type'],
        packages_count: r.packages_count,
        condition_status: r.condition_status,
        price: r.price,
      })),
    }

    createBatch(payload, {
      onSuccess: (created) => {
        const clientName =
          clients.find((c) => c.id === data.client_id)?.name_ar ??
          clients.find((c) => c.id === data.client_id)?.name ??
          `#${data.client_id}`
        setSuccessBatch({
          reference: data.batch_reference,
          entries: created,
          clientName,
          driverName: data.driver_name,
          driverPhone: data.driver_phone,
          vehiclePlate: data.vehicle_plate,
          goodsDescription: data.goods_description,
        })
        setRows([])
      },
    })
  }

  const handlePrint = () => {
    if (!successBatch) return
    openReceipt({
      reference: successBatch.reference,
      clientName: successBatch.clientName,
      driverName: successBatch.driverName,
      driverPhone: successBatch.driverPhone,
      vehiclePlate: successBatch.vehiclePlate,
      goodsDescription: successBatch.goodsDescription,
      date: new Date().toISOString(),
      entries: successBatch.entries.map((e) => ({
        entry_reference_number: e.entry_reference_number,
        yard_slot_number: getEntrySlot(e)?.slot_number,
        packages_count: e.packages_count,
        status_label: 'في الساحة',
      })),
    })
  }

  const startNewBatch = () => {
    setSuccessBatch(null)
    reset()
    setRows([])
    setZone('')
    setPalletCount(1)
    setTotalPackages(0)
  }

  if (successBatch) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-slide-up" dir="rtl">
        <div className="card p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-800">تم تسجيل دخول الدفعة بنجاح</h1>
          <p className="text-slate-500 text-sm" dir="ltr">
            {successBatch.reference} — {successBatch.entries.length} طلبية
          </p>
          <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="h-4 w-4 ml-2" />
              طباعة العقد
            </Button>
            <Button onClick={() => navigate('/yards/outbound')}>
              الانتقال إلى شاشة الخروج
              <ChevronLeft className="h-4 w-4 mr-2" />
            </Button>
            <Button variant="outline" onClick={startNewBatch}>
              <Plus className="h-4 w-4 ml-2" />
              دفعة جديدة
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-slide-up" dir="rtl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yards/dashboard" className="hover:text-navy-700 transition-colors">
              الساحات
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>حركة الدخول</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">تسجيل دخول دفعة (Inbound)</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            سجّل شحنة كاملة بعدة طلبيات (Pallets) في عملية واحدة
          </p>
        </div>
        <Link to="/yards/dashboard">
          <Button variant="outline">لوحة القيادة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<ClipboardList className="h-5 w-5" />} title="البيانات العامة">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                العميل <span className="text-red-500">*</span>
              </Label>
              <select
                {...register('client_id', { setValueAs: (v) => (v === '' ? 0 : Number(v)) })}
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

            <div className="space-y-2">
              <Label>
                رقم البوليصة / المرجع <span className="text-red-500">*</span>
              </Label>
              <Input
                {...register('batch_reference')}
                placeholder="REF-2026-6670"
                dir="ltr"
              />
              {errors.batch_reference && (
                <p className="text-sm text-red-500">{errors.batch_reference.message}</p>
              )}
              <p className="text-xs text-slate-400">
                يُستخدم كمرجع للشحنة (batch_reference) وكـ prefix لرمز كل طلبية
              </p>
            </div>

            <div className="space-y-2">
              <Label>نوع البضاعة</Label>
              <select
                {...register('entry_type', { setValueAs: (v) => Number(v) })}
                className={selectClassName}
              >
                <option value="0">حاوية</option>
                <option value="1">بضاعة</option>
                <option value="2">مركبة</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label>
                الساحة <span className="text-red-500">*</span>
              </Label>
              <select
                className={selectClassName}
                value={selectedYardId}
                onChange={(e) => {
                  setSelectedYardId(Number(e.target.value))
                  setZone('')
                  setRows([])
                }}
              >
                <option value="0">— اختر الساحة —</option>
                {yards.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name_ar}
                  </option>
                ))}
              </select>
              {selectedYardId === 0 && (
                <p className="text-xs text-slate-400">اختر الساحة لعرض المواقع الفارغة</p>
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>وصف البضاعة</Label>
              <textarea
                {...register('goods_description')}
                rows={2}
                className="w-full border rounded-md px-3 py-2 text-sm resize-none"
                placeholder="وصف مختصر للبضاعة..."
              />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Truck className="h-5 w-5" />} title="السائق والإشارات">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>اسم السائق</Label>
              <Input {...register('driver_name')} placeholder="اسم السائق" />
            </div>
            <div className="space-y-2">
              <Label>جوال السائق</Label>
              <Input {...register('driver_phone')} placeholder="05xxxxxxxx" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>رقم اللوحة</Label>
              <Input {...register('vehicle_plate')} placeholder="ABC 1234" dir="ltr" />
            </div>
            <div className="space-y-2 flex items-center gap-6 pt-6">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" {...register('is_hazardous')} className="rounded" />
                <span>بضاعة خطرة</span>
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" {...register('is_refrigerated')} className="rounded" />
                <span>مبردة</span>
              </label>
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard
          icon={<Wand2 className="h-5 w-5" />}
          title="محرك توليد الطلبيات (Palletization Engine)"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div className="space-y-2">
              <Label>المنطقة (Zone)</Label>
              <select
                className={selectClassName}
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                disabled={selectedYardId === 0}
              >
                <option value="">كل المناطق</option>
                {zones.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>عدد الطلبيات</Label>
              <Input
                type="number"
                min={1}
                value={palletCount}
                onChange={(e) => setPalletCount(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-2">
              <Label>إجمالي عدد الطرود</Label>
              <Input
                type="number"
                min={0}
                value={totalPackages}
                onChange={(e) => setTotalPackages(Number(e.target.value) || 0)}
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleGenerate}
                className="btn-primary w-full"
                disabled={selectedYardId === 0}
              >
                <Wand2 className="h-4 w-4" />
                توليد الطلبيات
              </button>
            </div>
          </div>

          {selectedYardId > 0 && emptySlots.length === 0 && (
            <p className="text-sm text-amber-600 mb-3">لا توجد مواقع فارغة في هذه الساحة</p>
          )}

          {rows.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-sm" dir="rtl">
                <thead className="table-header">
                  <tr>
                    <th className="table-header-cell">رمز الطلبية</th>
                    <th className="table-header-cell">الموقع</th>
                    <th className="table-header-cell">عدد الطرود</th>
                    <th className="table-header-cell">السعر (يومي)</th>
                    <th className="table-header-cell">الحالة</th>
                    <th className="table-header-cell w-12" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => {
                    const errs = rowErrors[index]
                    return (
                      <tr key={row.key} className="table-row align-top">
                        <td className="table-cell">
                          <Input
                            value={row.entry_reference_number}
                            dir="ltr"
                            className={errs?.entry_reference_number ? 'border-red-400' : ''}
                            onChange={(e) =>
                              updateRow(row.key, { entry_reference_number: e.target.value })
                            }
                          />
                          {errs?.entry_reference_number && (
                            <p className="text-xs text-red-500 mt-1">
                              {errs.entry_reference_number}
                            </p>
                          )}
                        </td>
                        <td className="table-cell">
                          <select
                            className={`${selectClassName} ${errs?.yard_slot_id ? 'border-red-400' : ''}`}
                            value={row.yard_slot_id}
                            onChange={(e) =>
                              updateRow(row.key, { yard_slot_id: Number(e.target.value) })
                            }
                          >
                            <option value="0">— اختر —</option>
                            {availableSlotsFor(row.yard_slot_id).map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.slot_number}
                                {s.zone ? ` (${s.zone})` : ''}
                              </option>
                            ))}
                          </select>
                          {errs?.yard_slot_id && (
                            <p className="text-xs text-red-500 mt-1">{errs.yard_slot_id}</p>
                          )}
                        </td>
                        <td className="table-cell">
                          <Input
                            type="number"
                            min={0}
                            value={row.packages_count}
                            onChange={(e) =>
                              updateRow(row.key, { packages_count: Number(e.target.value) || 0 })
                            }
                          />
                        </td>
                        <td className="table-cell">
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            value={row.price ?? ''}
                            onChange={(e) =>
                              updateRow(row.key, {
                                price: e.target.value === '' ? null : Number(e.target.value),
                              })
                            }
                          />
                        </td>
                        <td className="table-cell">
                          <select
                            className={selectClassName}
                            value={row.condition_status}
                            onChange={(e) =>
                              updateRow(row.key, {
                                condition_status: Number(e.target.value) as 0 | 1 | 2,
                              })
                            }
                          >
                            <option value="0">سليم</option>
                            <option value="1">تالف</option>
                            <option value="2">تلف جزئي</option>
                          </select>
                        </td>
                        <td className="table-cell">
                          <button
                            type="button"
                            onClick={() => removeRow(row.key)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            title="حذف الصف"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          <button
            type="button"
            onClick={addManualRow}
            className="btn-secondary btn-sm mt-3"
            disabled={selectedYardId === 0}
          >
            <Plus className="h-4 w-4" />
            إضافة صف يدويًا
          </button>
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/yards/dashboard">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[180px]">
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin ml-2" />
            ) : (
              <LogIn className="h-4 w-4 ml-2" />
            )}
            حفظ وتسجيل الدخول
          </Button>
        </div>
      </form>
    </div>
  )
}
