import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'
import { Eye } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { FieldError, IconButton } from './paperUi'
import { FILE_INPUT_CLASS, openPaperFile, PAPER_ACCEPT } from './paperFiles'
import { t } from '@/i18n/t'

interface Props<T extends FieldValues> {
  /** The form field holding the newly picked File (also the input id). */
  name: Path<T>
  label: string
  control: Control<T>
  error?: string
  /** Original name of the stored copy, if any. */
  storedName?: string | null
  /** Where the stored copy is downloaded from. */
  storedPath?: string
}

/** Picks a copy of a paper; shows the stored one (if any) with a button to open it. */
export function PaperCopyField<T extends FieldValues>({ name, label, control, error, storedName, storedPath }: Props<T>) {
  return (
    <div className="space-y-2 md:col-span-2">
      <Label htmlFor={name}>{storedName ? `${label} — ${t('استبدال')}` : label}</Label>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <input
            id={name}
            type="file"
            accept={PAPER_ACCEPT}
            onChange={(e) => field.onChange(e.target.files?.[0] ?? null)}
            className={FILE_INPUT_CLASS}
          />
        )}
      />
      {storedName && storedPath && (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <span>{t('المرفق الحالي')}:</span>
          <span className="truncate" dir="ltr">{storedName}</span>
          <IconButton label={t('عرض المرفق')} onClick={() => openPaperFile(storedPath)}>
            <Eye className="h-4 w-4" />
          </IconButton>
        </div>
      )}
      <FieldError message={error} />
    </div>
  )
}
