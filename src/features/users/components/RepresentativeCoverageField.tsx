import { Label } from '@/components/ui/label'
import { RepresentativeCoverageAreaMultiSelect } from '@/features/representative-coverage-areas/components/RepresentativeCoverageAreaMultiSelect'
import type { RepresentativeCoverageArea } from '@/features/representative-coverage-areas/types/representativeCoverageArea.type'
import { t } from '@/i18n/t'


interface RepresentativeCoverageFieldProps {
  value: number[]
  onChange: (ids: number[]) => void
  error?: string
  disabled?: boolean
  selectedAreas?: RepresentativeCoverageArea[]
}

export function RepresentativeCoverageField({
  value,
  onChange,
  error,
  disabled,
  selectedAreas,
}: RepresentativeCoverageFieldProps) {
  return (
    <div className="space-y-2 md:col-span-2">
      <Label>
        
        {t('نطاق عمل المندوب')} <span className="text-red-500">*</span>
      </Label>
      <p className="text-xs text-slate-500" dir="ltr">
        Representative Coverage
      </p>
      <RepresentativeCoverageAreaMultiSelect
        value={value}
        onChange={onChange}
        disabled={disabled}
        selectedAreas={selectedAreas}
      />
      {error ? <p className="text-sm text-red-500">{error}</p> : null}
    </div>
  )
}
