import { useState } from 'react'
import { useForm } from 'react-hook-form'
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
} from 'lucide-react'
import { toast } from 'sonner'
import { useYards } from '@/features/yards/hooks/useYards'
import { useYardSlots } from '@/features/yards/hooks/useYardSlots'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useCreateYardEntryBatch } from '../hooks/useCreateYardEntryBatch'
import {
  parseBatchRowErrors,
  type CreateYardEntryBatchInput,
} from '../types/yardEntryBatch.type'
import { ENTRY_TYPES, ENTRY_TYPE_LABELS, type YardEntry, type YardEntryType } from '../types/yardEntry.type'
import { t } from '@/i18n/t'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

interface BatchFormValues {
  client_id: number | null
  external_reference: string
  entry_type: YardEntryType
}

interface DraftRow {
  key: string
  entry_number: string
  yard_slot_id: number | null
  item_description: string
  free_days: number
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
      <div className="bg-slate-50 px-4 py-4 sm:px-6 border-b border-slate-100 flex items-center gap-2">
        <span className="text-navy-700">{icon}</span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </div>
  )
}

let rowKeySeq = 0
const nextRowKey = () => `row-${++rowKeySeq}-${Date.now()}`

function emptyRow(prefix = 'YE', index = 1): DraftRow {
  return {
    key: nextRowKey(),
    entry_number: `${prefix}-${index}`,
    yard_slot_id: null,
    item_description: '',
    free_days: 0,
  }
}

export function YardInboundPage() {
  const navigate = useNavigate()
  const [selectedYardId, setSelectedYardId] = useState(0)
  const [rows, setRows] = useState<DraftRow[]>([emptyRow()])
  const [successBatch, setSuccessBatch] = useState<{
    reference: string
    entries: YardEntry[]
  } | null>(null)

  const { data: yardsData } = useYards({ per_page: 200, status: 'active' })
  const yards = getPaginatedItems(yardsData).filter((y) => y.is_active)

  const { data: slotsData } = useYardSlots(selectedYardId, { per_page: 200, status: 'available' })
  const emptySlots = getPaginatedItems(slotsData)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
  } = useForm<BatchFormValues>({
    defaultValues: {
      client_id: null,
      external_reference: '',
      entry_type: 'standalone',
    },
  })

  const clientId = watch('client_id')
  const externalReference = watch('external_reference')

  const {
    mutate: createBatch,
    isPending,
    error: batchError,
  } = useCreateYardEntryBatch(selectedYardId || undefined)

  const rowErrors = parseBatchRowErrors(getValidationErrors(batchError))
  const selectedSlotIds = new Set(rows.map((r) => r.yard_slot_id).filter((id): id is number => !!id))

  const availableSlotsFor = (currentSlotId: number | null) =>
    emptySlots.filter((s) => s.id === currentSlotId || !selectedSlotIds.has(s.id))

  const updateRow = (key: string, patch: Partial<DraftRow>) => {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  const addRow = () => {
    setRows((prev) => [...prev, emptyRow(externalReference || 'YE', prev.length + 1)])
  }

  const duplicateRow = (key: string) => {
    setRows((prev) => {
      const source = prev.find((row) => row.key === key)
      if (!source) return prev
      return [
        ...prev,
        {
          ...source,
          key: nextRowKey(),
          entry_number: `${source.entry_number}-copy`,
          yard_slot_id: null,
        },
      ]
    })
  }

  const onSubmit = (data: BatchFormValues) => {
    if (!selectedYardId) {
      toast.error(t('اختر الساحة أولاً'))
      return
    }
    if (rows.length === 0) {
      toast.error(t('أضف صفاً واحداً على الأقل'))
      return
    }

    const seen = new Set<string>()
    for (const row of rows) {
      if (!row.entry_number.trim()) {
        toast.error(t('يوجد صف بدون رقم دخول'))
        return
      }
      if (seen.has(row.entry_number)) {
        toast.error(`رقم الدخول "${row.entry_number}" مكرر`)
        return
      }
      seen.add(row.entry_number)
    }

    const payload: CreateYardEntryBatchInput = {
      yard_id: selectedYardId,
      client_id: data.client_id,
      external_reference: data.external_reference || null,
      entry_type: data.entry_type,
      entries: rows.map((row) => ({
        entry_number: row.entry_number,
        yard_slot_id: row.yard_slot_id,
        item_description: row.item_description || null,
        free_days: row.free_days,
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
          <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
            <Button onClick={() => navigate('/yard-entries')}>{t('سجلات الدخول والخروج')}</Button>
            <Button
              variant="outline"
              onClick={() => {
                setSuccessBatch(null)
                reset()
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
    <div className="max-w-5xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yard-entries" className="hover:text-navy-700 transition-colors">
              
              {t('سجلات الدخول والخروج')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('دخول دفعة')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{t('تسجيل دخول دفعة')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('اختر الساحة ثم أضف صفوفاً متعددة في عملية واحدة')}</p>
        </div>
        <Link to="/yard-entries" className="shrink-0">
          <Button variant="outline" className="w-full sm:w-auto">{t('العودة')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<ClipboardList className="h-5 w-5" />} title={t('البيانات المشتركة')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                
                {t('الساحة')} <span className="text-red-500">*</span>
              </Label>
              <select
                className={selectClassName}
                value={selectedYardId}
                onChange={(e) => {
                  setSelectedYardId(Number(e.target.value))
                  setRows((prev) => prev.map((row) => ({ ...row, yard_slot_id: null })))
                }}
              >
                <option value="0">{t('— اختر الساحة —')}</option>
                {yards.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.code} — {y.name_ar}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>{t('نوع الدخول')}</Label>
              <select {...register('entry_type')} className={selectClassName}>
                {ENTRY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(ENTRY_TYPE_LABELS[type])}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>{t('العميل')}</Label>
              <ClientSelect
                value={clientId}
                onChange={(id) => setValue('client_id', id)}
                allowEmpty
                emptyLabel={t('— بدون عميل —')}
                className={selectClassName}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('مرجع الدفعة')}</Label>
              <Input {...register('external_reference')} placeholder={t('اختياري')} dir="ltr" />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Plus className="h-5 w-5" />} title={t('صفوف الدخول')}>
          {selectedYardId > 0 && emptySlots.length === 0 && (
            <p className="text-sm text-amber-600 mb-3">{t('لا توجد مواقع متاحة حالياً — يمكن الإرسال بدون موقع')}</p>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">{t('رقم الدخول')}</th>
                  <th className="table-header-cell">{t('الموقع')}</th>
                  <th className="table-header-cell">{t('وصف الحمولة')}</th>
                  <th className="table-header-cell">{t('أيام مجانية')}</th>
                  <th className="table-header-cell w-24" />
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
                          value={row.yard_slot_id ?? 0}
                          onChange={(e) =>
                            updateRow(row.key, {
                              yard_slot_id: Number(e.target.value) || null,
                            })
                          }
                          disabled={!selectedYardId}
                        >
                          <option value="0">{t('— بدون موقع —')}</option>
                          {availableSlotsFor(row.yard_slot_id).map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.slot_code}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="table-cell">
                        <Input
                          value={row.item_description}
                          onChange={(e) => updateRow(row.key, { item_description: e.target.value })}
                        />
                      </td>
                      <td className="table-cell">
                        <Input
                          type="number"
                          min={0}
                          value={row.free_days}
                          onChange={(e) =>
                            updateRow(row.key, { free_days: Number(e.target.value) || 0 })
                          }
                        />
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1">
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
                  )
                })}
              </tbody>
            </table>
          </div>

          <button type="button" onClick={addRow} className="btn-secondary btn-sm mt-3">
            <Plus className="h-4 w-4" />
            
            {t('إضافة صف')}
          </button>
        </FormSectionCard>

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
