import { Trash2, Container } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'
import type { ShipmentContainerFormInput } from '../../schemas/shipment.schema'
import {
  CONTAINER_STATUSES,
  CONTAINER_STATUS_LABELS,
} from '../../utils/shipmentLabels'

interface ShipmentWizardContainersStepProps {
  containers: ShipmentContainerFormInput[]
  onChange: (containers: ShipmentContainerFormInput[]) => void
  disabled?: boolean
}

function parseOptionalNumber(value: string): number | null {
  if (value === '' || Number.isNaN(Number(value))) return null
  return Number(value)
}

const compactField = 'h-8 text-sm py-1 px-2'

export function ShipmentWizardContainersStep({
  containers,
  onChange,
  disabled = false,
}: ShipmentWizardContainersStepProps) {
  const duplicateNumbers = new Set(
    containers
      .map((item) => item.container_number.trim().toLowerCase())
      .filter(Boolean)
      .filter((number, index, all) => all.indexOf(number) !== index)
  )

  const patch = (index: number, partial: Partial<ShipmentContainerFormInput>) => {
    onChange(containers.map((item, i) => (i === index ? { ...item, ...partial } : item)))
  }

  const remove = (index: number) => {
    onChange(containers.filter((_, i) => i !== index))
  }

  if (containers.length === 0) {
    return (
      <EmptyState
        title="لا توجد بطاقات حاويات"
        description="أدخل عدد الحاويات في خطوة بيانات الشحن لإنشاء البطاقات."
        icon={Container}
      />
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">
        {disabled
          ? 'الحاويات مقفلة بعد مغادرة مرحلة التشغيل'
          : 'أدخل بيانات كل حاوية في بطاقتها. رقم الحاوية مطلوب ولا يُسمح بالتكرار.'}
      </p>

      <div className="space-y-2">
        {containers.map((container, index) => {
          const numberKey = container.container_number.trim().toLowerCase()
          const isDuplicate = Boolean(numberKey) && duplicateNumbers.has(numberKey)

          return (
            <div
              key={container.id ?? `container-card-${index}`}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">حاوية {index + 1}</span>
                {!disabled && (
                  <button
                    type="button"
                    className="text-red-600 p-1 rounded hover:bg-red-50"
                    onClick={() => remove(index)}
                    aria-label={`حذف حاوية ${index + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                <div className="space-y-1 col-span-2">
                  <Label className="text-xs">رقم الحاوية *</Label>
                  <Input
                    dir="ltr"
                    className={`font-mono ${compactField}`}
                    value={container.container_number}
                    disabled={disabled}
                    onChange={(e) => patch(index, { container_number: e.target.value })}
                  />
                  {isDuplicate && (
                    <p className="text-[11px] text-red-500">رقم مكرر</p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">الحجم</Label>
                  <Input
                    dir="ltr"
                    placeholder="40"
                    className={compactField}
                    value={container.container_size ?? ''}
                    disabled={disabled}
                    onChange={(e) => patch(index, { container_size: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">النوع</Label>
                  <Input
                    dir="ltr"
                    placeholder="HC"
                    className={compactField}
                    value={container.container_type ?? ''}
                    disabled={disabled}
                    onChange={(e) => patch(index, { container_type: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">الختم</Label>
                  <Input
                    dir="ltr"
                    className={compactField}
                    value={container.seal_number ?? ''}
                    disabled={disabled}
                    onChange={(e) => patch(index, { seal_number: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">الوزن (kg)</Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    dir="ltr"
                    className={compactField}
                    value={container.gross_weight ?? ''}
                    disabled={disabled}
                    onChange={(e) =>
                      patch(index, { gross_weight: parseOptionalNumber(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">الحالة</Label>
                  <select
                    className={`input w-full ${compactField}`}
                    value={container.current_status ?? 'registered'}
                    disabled={disabled}
                    onChange={(e) =>
                      patch(index, {
                        current_status:
                          e.target.value as ShipmentContainerFormInput['current_status'],
                      })
                    }
                  >
                    {CONTAINER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {CONTAINER_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 col-span-2 md:col-span-5">
                  <Label className="text-xs">ملاحظات</Label>
                  <Input
                    className={compactField}
                    value={container.notes ?? ''}
                    disabled={disabled}
                    onChange={(e) => patch(index, { notes: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
