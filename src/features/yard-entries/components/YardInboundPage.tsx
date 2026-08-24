import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  ClipboardList,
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
import { SERVICE_CODE } from '@/features/yard-service-rates/types/yardServiceRate.type'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePrintReceiptStore } from '@/store/printReceiptStore'
import { useCreateYardEntryBatch } from '../hooks/useCreateYardEntryBatch'
import {
  parseBatchRowErrors,
  type CreateYardEntryBatchInput,
} from '../types/yardEntryBatch.type'
import { ENTRY_TYPES, ENTRY_TYPE_LABELS, getEntrySlot, type YardEntry, type YardEntryType } from '../types/yardEntry.type'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

interface BatchFormValues {
  client_id: number
  external_reference: string
  entry_type: YardEntryType
}

interface DraftRow {
  key: string
  entry_number: string
  yard_slot_id: number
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
  const [rowCount, setRowCount] = useState(1)
  const [rows, setRows] = useState<DraftRow[]>([])
  const [successBatch, setSuccessBatch] = useState<{
    reference: string
    entries: YardEntry[]
    clientName: string
  } | null>(null)

  const { data: yardsData } = useYards({ per_page: 200 })
  const yards = getPaginatedItems(yardsData).filter((y) => y.is_active)

  const { data: slotsData } = useYardSlots(selectedYardId, { per_page: 200, status: 'available' })
  const emptySlots = getPaginatedItems(slotsData)

  const { data: clientsData } = useClients({ per_page: 200 })
  const clients = getPaginatedItems(clientsData)

  const { data: ratesData } = useYardServiceRates(
    { per_page: 200, yard_id: selectedYardId || undefined },
    selectedYardId > 0
  )
  const rates = getPaginatedItems(ratesData)
  const dailyStorageRate = rates.find((r) => r.service_code === SERVICE_CODE.DAILY_STORAGE)

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<BatchFormValues>({
    defaultValues: {
      client_id: 0,
      external_reference: '',
      entry_type: 'standalone',
    },
  })

  const externalReference = watch('external_reference')

  const {
    mutate: createBatch,
    isPending,
    error: batchError,
  } = useCreateYardEntryBatch(selectedYardId || undefined)

  const rowErrors = parseBatchRowErrors(getValidationErrors(batchError))

  const selectedSlotIds = new Set(rows.map((r) => r.yard_slot_id).filter((id) => id > 0))

  const availableSlotsFor = (currentSlotId: number) =>
    emptySlots.filter((s) => s.id === currentSlotId || !selectedSlotIds.has(s.id))

  const handleGenerate = () => {
    if (!selectedYardId) {
      toast.error('اختر الساحة أولاً')
      return
    }
    if (rowCount <= 0) {
      toast.error('عدد السجلات يجب أن يكون أكبر من صفر')
      return
    }
    if (emptySlots.length < rowCount) {
      toast.error(`لا يوجد سوى ${emptySlots.length} موقع متاح في هذه الساحة`)
      return
    }

    const refPrefix = externalReference || 'REF'
    const generated: DraftRow[] = Array.from({ length: rowCount }, (_, i) => ({
      key: nextRowKey(),
      entry_number: `${refPrefix}-${i + 1}`,
      yard_slot_id: emptySlots[i]?.id ?? 0,
    }))
    setRows(generated)
  }

  const updateRow = (key: string, patch: Partial<DraftRow>) => {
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
        entry_number: `${externalReference || 'REF'}-${prev.length + 1}`,
        yard_slot_id: 0,
      },
    ])
  }

  const onSubmit = (data: BatchFormValues) => {
    if (!selectedYardId) {
      toast.error('اختر الساحة')
      return
    }
    if (!data.client_id) {
      toast.error('اختر العميل')
      return
    }
    if (!data.external_reference.trim()) {
      toast.error('أدخل المرجع الخارجي')
      return
    }
    if (rows.length === 0) {
      toast.error('يجب توليد السجلات أولاً')
      return
    }

    const seen = new Set<string>()
    for (const row of rows) {
      if (!row.entry_number.trim()) {
        toast.error('يوجد صف بدون رقم سجل')
        return
      }
      if (seen.has(row.entry_number)) {
        toast.error(`رقم السجل "${row.entry_number}" مكرر`)
        return
      }
      seen.add(row.entry_number)
      if (!row.yard_slot_id) {
        toast.error('يجب اختيار موقع متاح لكل سجل')
        return
      }
    }

    const payload: CreateYardEntryBatchInput = {
      yard_id: selectedYardId,
      client_id: data.client_id,
      external_reference: data.external_reference,
      entry_type: data.entry_type,
      entries: rows.map((r) => ({
        entry_number: r.entry_number,
        yard_slot_id: r.yard_slot_id,
      })),
    }

    createBatch(payload, {
      onSuccess: (created) => {
        const clientName =
          clients.find((c) => c.id === data.client_id)?.name_ar ??
          clients.find((c) => c.id === data.client_id)?.name ??
          `#${data.client_id}`
        setSuccessBatch({
          reference: data.external_reference,
          entries: created,
          clientName,
        })
        setRows([])
      },
    })
  }

  const handlePrint = () => {
    if (!successBatch) return
    const first = successBatch.entries[0]
    openReceipt({
      entry_number: first.entry_number,
      external_reference: successBatch.reference,
      displayReference: successBatch.reference,
      batches: [
        {
          external_reference: successBatch.reference,
          entries: successBatch.entries.map((e) => ({
            entry_number: e.entry_number,
            yard_slot_code: getEntrySlot(e)?.slot_code,
          })),
        },
      ],
    })
  }

  const startNewBatch = () => {
    setSuccessBatch(null)
    reset()
    setRows([])
    setRowCount(1)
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
            {successBatch.reference} — {successBatch.entries.length} سجل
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
            <Link to="/yard-entries" className="hover:text-navy-700 transition-colors">
              الساحات
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>حركة الدخول</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">تسجيل دخول دفعة (Inbound)</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            سجّل عدة سجلات دخول في عملية واحدة
          </p>
        </div>
        <Link to="/yard-entries">
          <Button variant="outline">سجلات الدخول</Button>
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
                <p className="text-sm text-red-500">العميل مطلوب</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>
                المرجع الخارجي <span className="text-red-500">*</span>
              </Label>
              <Input
                {...register('external_reference', { required: true })}
                placeholder="REF-2026-6670"
                dir="ltr"
              />
              <p className="text-xs text-slate-400">
                يُستخدم كمرجع للدفعة وكـ prefix لرقم كل سجل
              </p>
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

            <div className="space-y-2">
              <Label>
                الساحة <span className="text-red-500">*</span>
              </Label>
              <select
                className={selectClassName}
                value={selectedYardId}
                onChange={(e) => {
                  setSelectedYardId(Number(e.target.value))
                  setRows([])
                }}
              >
                <option value="0">— اختر الساحة —</option>
                {yards.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.code} — {y.name_ar}
                  </option>
                ))}
              </select>
            </div>

            {dailyStorageRate && (
              <div className="md:col-span-2 text-sm text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
                سعر التخزين اليومي ({dailyStorageRate.service_code}):{' '}
                <span className="font-medium text-navy-700">
                  {Number(dailyStorageRate.rate).toLocaleString('ar-SA')} ر.س /{' '}
                  {dailyStorageRate.billing_unit}
                </span>
              </div>
            )}
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Wand2 className="h-5 w-5" />} title="توليد السجلات">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="space-y-2">
              <Label>عدد السجلات</Label>
              <Input
                type="number"
                min={1}
                value={rowCount}
                onChange={(e) => setRowCount(Number(e.target.value) || 0)}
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
                توليد السجلات
              </button>
            </div>
          </div>

          {selectedYardId > 0 && emptySlots.length === 0 && (
            <p className="text-sm text-amber-600 mb-3">لا توجد مواقع متاحة في هذه الساحة</p>
          )}

          {rows.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-sm" dir="rtl">
                <thead className="table-header">
                  <tr>
                    <th className="table-header-cell">رقم السجل</th>
                    <th className="table-header-cell">الموقع</th>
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
                            value={row.entry_number}
                            dir="ltr"
                            className={errs?.entry_number ? 'border-red-400' : ''}
                            onChange={(e) => updateRow(row.key, { entry_number: e.target.value })}
                          />
                          {errs?.entry_number && (
                            <p className="text-xs text-red-500 mt-1">{errs.entry_number}</p>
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
                                {s.slot_code}
                              </option>
                            ))}
                          </select>
                          {errs?.yard_slot_id && (
                            <p className="text-xs text-red-500 mt-1">{errs.yard_slot_id}</p>
                          )}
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
          <Link to="/yard-entries">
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
