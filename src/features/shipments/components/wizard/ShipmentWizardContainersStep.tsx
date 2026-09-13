import { Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import type { ShipmentContainerFormInput } from '../../schemas/shipment.schema'
import {
  CONTAINER_STATUSES,
  CONTAINER_STATUS_LABELS,
} from '../../utils/shipmentLabels'
import { t } from '@/i18n/t'

interface ShipmentWizardContainersStepProps {
  containers: ShipmentContainerFormInput[]
  onChange: (containers: ShipmentContainerFormInput[]) => void
  disabled?: boolean
}

function parseOptionalNumber(value: string): number | null {
  if (value === '' || Number.isNaN(Number(value))) return null
  return Number(value)
}

const compactField = 'h-9 text-sm py-1 px-2 rounded-md'
const rowGrid =
  'grid min-w-[920px] items-center gap-x-2 [grid-template-columns:2rem_minmax(10rem,1.3fr)_4.5rem_4.5rem_minmax(6rem,0.85fr)_5.75rem_8rem_minmax(8rem,1.2fr)_2rem]'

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

  if (containers.length === 0) return null

  const fields = (container: ShipmentContainerFormInput, index: number) => {
    const numberKey = container.container_number.trim().toLowerCase()
    const isDuplicate = Boolean(numberKey) && duplicateNumbers.has(numberKey)

    return {
      number: (
        <Input
          dir="ltr"
          aria-label={`رقم الحاوية ${index + 1}`}
          className={cn(
            'font-mono',
            compactField,
            isDuplicate && 'border-red-400 focus-visible:ring-red-200'
          )}
          value={container.container_number}
          disabled={disabled}
          title={isDuplicate ? t('رقم مكرر') : undefined}
          onChange={(e) => patch(index, { container_number: e.target.value })}
        />
      ),
      duplicate: isDuplicate ? (
        <p className="mt-0.5 text-[10px] leading-none text-red-500">{t('رقم مكرر')}</p>
      ) : null,
      size: (
        <Input
          dir="ltr"
          placeholder="40"
          aria-label={`حجم الحاوية ${index + 1}`}
          className={compactField}
          value={container.container_size ?? ''}
          disabled={disabled}
          onChange={(e) => patch(index, { container_size: e.target.value })}
        />
      ),
      type: (
        <Input
          dir="ltr"
          placeholder="HC"
          aria-label={`نوع الحاوية ${index + 1}`}
          className={compactField}
          value={container.container_type ?? ''}
          disabled={disabled}
          onChange={(e) => patch(index, { container_type: e.target.value })}
        />
      ),
      seal: (
        <Input
          dir="ltr"
          aria-label={`ختم الحاوية ${index + 1}`}
          className={compactField}
          value={container.seal_number ?? ''}
          disabled={disabled}
          onChange={(e) => patch(index, { seal_number: e.target.value })}
        />
      ),
      weight: (
        <Input
          type="number"
          min={0}
          step="0.01"
          dir="ltr"
          aria-label={`وزن الحاوية ${index + 1}`}
          className={compactField}
          value={container.gross_weight ?? ''}
          disabled={disabled}
          onChange={(e) =>
            patch(index, { gross_weight: parseOptionalNumber(e.target.value) })
          }
        />
      ),
      status: (
        <select
          aria-label={`حالة الحاوية ${index + 1}`}
          className={cn('input w-full min-w-0', compactField)}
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
              {t(CONTAINER_STATUS_LABELS[status])}
            </option>
          ))}
        </select>
      ),
      notes: (
        <Input
          aria-label={`ملاحظات الحاوية ${index + 1}`}
          className={compactField}
          value={container.notes ?? ''}
          disabled={disabled}
          onChange={(e) => patch(index, { notes: e.target.value })}
        />
      ),
      remove: !disabled ? (
        <button
          type="button"
          className="flex h-7 w-7 items-center justify-center rounded text-red-600 hover:bg-red-50"
          onClick={() => remove(index)}
          aria-label={`حذف حاوية ${index + 1}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ) : (
        <span />
      ),
    }
  }

  return (
    <div className="w-full min-w-0 space-y-2">
      <p className="text-xs text-slate-500">
        {disabled
          ? t('الحاويات مقفلة بعد مغادرة مرحلة التشغيل')
          : t('كل حاوية في سطر واحد. رقم الحاوية مطلوب ولا يُسمح بالتكرار.')}
      </p>

      <div className="space-y-3 md:hidden">
        {containers.map((container, index) => {
          const row = fields(container, index)
          return (
            <div
              key={container.id ?? `container-card-${index}`}
              className="space-y-3 rounded-lg border border-slate-200 bg-white p-3 shadow-[0_1px_0_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-navy-50 text-[11px] font-semibold text-navy-700 tabular-nums">
                  {index + 1}
                </span>
                {row.remove}
              </div>
              <div className="min-w-0 space-y-1">
                <Label className="text-[11px] text-slate-500">{t('رقم الحاوية *')}</Label>
                {row.number}
                {row.duplicate}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0 space-y-1">
                  <Label className="text-[11px] text-slate-500">{t('الحجم')}</Label>
                  {row.size}
                </div>
                <div className="min-w-0 space-y-1">
                  <Label className="text-[11px] text-slate-500">{t('النوع')}</Label>
                  {row.type}
                </div>
                <div className="min-w-0 space-y-1">
                  <Label className="text-[11px] text-slate-500">{t('الختم')}</Label>
                  {row.seal}
                </div>
                <div className="min-w-0 space-y-1">
                  <Label className="text-[11px] text-slate-500">{t('الوزن (kg)')}</Label>
                  {row.weight}
                </div>
              </div>
              <div className="min-w-0 space-y-1">
                <Label className="text-[11px] text-slate-500">{t('الحالة')}</Label>
                {row.status}
              </div>
              <div className="min-w-0 space-y-1">
                <Label className="text-[11px] text-slate-500">{t('ملاحظات')}</Label>
                {row.notes}
              </div>
            </div>
          )
        })}
      </div>

      <div className="hidden min-w-0 overflow-x-auto md:block">
        <div className="space-y-2">
          <div className={cn(rowGrid, 'px-3 text-[11px] font-medium text-slate-500')}>
            <span />
            <span>{t('رقم الحاوية *')}</span>
            <span>{t('الحجم')}</span>
            <span>{t('النوع')}</span>
            <span>{t('الختم')}</span>
            <span>{t('الوزن (kg)')}</span>
            <span>{t('الحالة')}</span>
            <span>{t('ملاحظات')}</span>
            <span />
          </div>

          {containers.map((container, index) => {
            const row = fields(container, index)
            return (
              <div
                key={container.id ?? `container-row-${index}`}
                className={cn(
                  rowGrid,
                  'rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-[0_1px_0_rgba(15,23,42,0.03)]'
                )}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-navy-50 text-[11px] font-semibold text-navy-700 tabular-nums">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  {row.number}
                  {row.duplicate}
                </div>
                {row.size}
                {row.type}
                {row.seal}
                {row.weight}
                {row.status}
                {row.notes}
                {row.remove}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
