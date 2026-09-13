import { X } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useRepresentativeCoverageAreas } from '../hooks/useRepresentativeCoverageAreas'
import {
  getCoverageAreaDisplayName,
  type RepresentativeCoverageArea,
} from '../types/representativeCoverageArea.type'

interface RepresentativeCoverageAreaMultiSelectProps {
  value: number[]
  onChange: (ids: number[]) => void
  disabled?: boolean
  selectedAreas?: RepresentativeCoverageArea[]
}

export function RepresentativeCoverageAreaMultiSelect({
  value,
  onChange,
  disabled,
  selectedAreas = [],
}: RepresentativeCoverageAreaMultiSelectProps) {
  const { data, isLoading, error } = useRepresentativeCoverageAreas({
    per_page: 200,
    status: 'active',
  })
  const areas = getPaginatedItems(data)
  const selected = new Set(value)
  const extras = selectedAreas.filter(
    (area) => selected.has(area.id) && !areas.some((item) => item.id === area.id)
  )
  const options = [...extras, ...areas]
  const selectedOptions = options.filter((area) => selected.has(area.id))

  const toggle = (id: number) => {
    if (disabled) return
    if (selected.has(id)) {
      onChange(value.filter((item) => item !== id))
      return
    }
    onChange([...value, id])
  }

  if (error) {
    return (
      <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
        تعذر تحميل نطاقات عمل المندوب — تأكد من صلاحية العرض.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {selectedOptions.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selectedOptions.map((area) => (
            <span
              key={area.id}
              className="inline-flex max-w-full items-center gap-1 rounded-full bg-navy-50 px-2.5 py-1 text-xs font-medium text-navy-800"
            >
              <span className="min-w-0 truncate">{getCoverageAreaDisplayName(area)}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => toggle(area.id)}
                className="rounded-full p-0.5 text-navy-600 hover:bg-navy-100 hover:text-navy-900 disabled:opacity-50"
                aria-label={`إزالة ${getCoverageAreaDisplayName(area)}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-500">
          {isLoading ? 'جارٍ تحميل النطاقات...' : 'لم يتم اختيار نطاق بعد'}
        </p>
      )}

      <div className="max-h-52 overflow-y-auto rounded-lg border border-slate-200 bg-white">
        {options.length === 0 && !isLoading ? (
          <p className="px-3 py-3 text-sm text-slate-500">لا توجد نطاقات متاحة</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {options.map((area) => {
              const checked = selected.has(area.id)
              const label = getCoverageAreaDisplayName(area)
              return (
                <li key={area.id}>
                  <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-slate-50">
                    <Checkbox
                      checked={checked}
                      disabled={disabled || isLoading}
                      onChange={() => toggle(area.id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0 text-sm text-slate-800">
                      <span className="block break-words font-medium">{label}</span>
                      {area.name_en && area.name_en !== label ? (
                        <span className="block text-xs text-slate-500" dir="ltr">
                          {area.name_en}
                        </span>
                      ) : null}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
