import type { FieldValues, Path, UseFormRegister } from 'react-hook-form'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'

const SIDES = [
  { field: 'works_with_transport', label: 'النقل' },
  { field: 'works_with_yards', label: 'الساحات' },
]

/** Which side of the business the client or supplier deals with; at least one. */
export function PartySidesField<T extends FieldValues>({ register, error }: { register: UseFormRegister<T>; error?: string }) {
  return (
    <div className="space-y-1.5">
      <Label>{t('يتعامل مع')}<span className="text-red-500" aria-hidden> *</span></Label>
      <div className="flex h-10 items-center gap-5 text-sm text-slate-700">
        {SIDES.map(({ field, label }) => (
          <label key={field} className="flex items-center gap-2">
            <input type="checkbox" {...register(field as Path<T>)} className="h-5 w-5 rounded border-slate-300" />
            {t(label)}
          </label>
        ))}
      </div>
      {error && <p className="text-sm text-red-500">{t(error)}</p>}
    </div>
  )
}
