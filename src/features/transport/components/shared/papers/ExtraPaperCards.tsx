import { Controller, useFieldArray, useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Eye, FileText, SquarePlus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PaperCard } from '@/components/shared/PaperCard'
import type { PapersFormFields } from '../../../schemas/paper.schema'
import { emptyExtraPaper } from '../../../utils/paperForm'
import { ExpiryBadge } from '../TransportRegisterTable'
import { extraPaperKey } from './usePaperAccordion'
import { FieldError, IconButton } from './paperUi'
import { FILE_INPUT_CLASS, openPaperFile, PAPER_ACCEPT } from './paperFiles'
import { t } from '@/i18n/t'

interface Props<T extends PapersFormFields> {
  register: UseFormRegister<T>
  control: Control<T>
  errors: FieldErrors<T>
  /** The open card's key (shared with the fixed cards: one open at a time). */
  open: string | null
  setOpen: (key: string | null) => void
  toggle: (key: string) => void
  /** Where a stored file is downloaded from; absent while creating. */
  filePath?: (fileId: number) => string
}

/** The files of one card: the saved ones (view / remove) and the newly picked ones. */
function PaperFiles({ index, control, filePath }: { index: number; control: Control<PapersFormFields>; filePath?: (fileId: number) => string }) {
  return (
    <Controller
      name={`extra_papers.${index}.files`}
      control={control}
      render={({ field: newFiles, fieldState }) => (
        <Controller
          name={`extra_papers.${index}.stored_files`}
          control={control}
          render={({ field: stored }) => (
            <Controller
              name={`extra_papers.${index}.removed_file_ids`}
              control={control}
              render={({ field: removed }) => (
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor={`extra_papers.${index}.files`}>{t('الملفات')}</Label>
                  {stored.value.length > 0 || newFiles.value.length > 0 ? (
                    <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {stored.value.map((file) => (
                        <li key={`s-${file.id}`} className="flex items-center gap-2 px-3 py-2 text-sm">
                          <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                          <span className="min-w-0 flex-1 truncate" dir="ltr">{file.name}</span>
                          {filePath && (
                            <IconButton label={t('عرض المرفق')} onClick={() => openPaperFile(filePath(file.id))}>
                              <Eye className="h-4 w-4" />
                            </IconButton>
                          )}
                          <IconButton
                            danger
                            label={t('إزالة الملف')}
                            onClick={() => {
                              stored.onChange(stored.value.filter((f) => f.id !== file.id))
                              removed.onChange([...removed.value, file.id])
                            }}
                          >
                            <X className="h-4 w-4" />
                          </IconButton>
                        </li>
                      ))}
                      {newFiles.value.map((file, i) => (
                        <li key={`n-${i}-${file.name}`} className="flex items-center gap-2 px-3 py-2 text-sm">
                          <FileText className="h-4 w-4 shrink-0 text-brand-steel" />
                          <span className="min-w-0 flex-1 truncate" dir="ltr">{file.name}</span>
                          <span className="text-[11px] text-slate-400">{t('جديد')}</span>
                          <IconButton danger label={t('إزالة الملف')} onClick={() => newFiles.onChange(newFiles.value.filter((_, j) => j !== i))}>
                            <X className="h-4 w-4" />
                          </IconButton>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <input
                    id={`extra_papers.${index}.files`}
                    type="file"
                    multiple
                    accept={PAPER_ACCEPT}
                    onChange={(e) => {
                      const picked = Array.from(e.target.files ?? [])
                      if (picked.length) newFiles.onChange([...newFiles.value, ...picked])
                      // Cleared, so the same file can be picked again after removing it.
                      e.target.value = ''
                    }}
                    className={FILE_INPUT_CLASS}
                  />
                  <p className="text-[11.5px] text-slate-400">{t('PDF أو صورة، حتى 10 ميجا')}</p>
                  <FieldError message={fieldState.error?.message} />
                </div>
              )}
            />
          )}
        />
      )}
    />
  )
}

/**
 * The papers the user adds and names (drivers and vehicles): one card each,
 * with its own fields and files, and a button that adds a card.
 */
export function ExtraPaperCards<T extends PapersFormFields>({
  register: registerProp,
  control: controlProp,
  errors: errorsProp,
  open,
  setOpen,
  toggle,
  filePath,
}: Props<T>) {
  const register = registerProp as unknown as UseFormRegister<PapersFormFields>
  const control = controlProp as unknown as Control<PapersFormFields>
  const errors = errorsProp as FieldErrors<PapersFormFields>

  // keyName: the papers carry their own `id` (the stored paper).
  const { fields, append, remove } = useFieldArray({ control, name: 'extra_papers', keyName: 'rowKey' })
  const papers = useWatch({ control, name: 'extra_papers' })

  const addCard = () => {
    const paper = emptyExtraPaper()
    append(paper, { shouldFocus: false })
    setOpen(extraPaperKey(paper.uid))
  }

  return (
    <>
      {fields.map((row, index) => {
        const key = extraPaperKey(row.uid)
        const paper = papers?.[index]
        const rowErrors = errors.extra_papers?.[index]
        const fileCount = (paper?.stored_files?.length ?? 0) + (paper?.files?.length ?? 0)
        const field = (name: string) => `extra_papers.${index}.${name}`
        return (
          <PaperCard
            key={row.rowKey}
            id={`extra-${row.uid}`}
            icon={<FileText className="h-5 w-5" />}
            title={paper?.name?.trim() || t('كارد جديد')}
            summary={paper?.number || undefined}
            hasFile={fileCount > 0}
            hasError={rowErrors !== undefined}
            open={open === key}
            onToggle={() => toggle(key)}
          >
            <div className="space-y-2">
              <Label htmlFor={field('name')}>
                {t('اسم الكارد')} <span className="text-red-500">*</span>
              </Label>
              <Input
                id={field('name')}
                {...register(`extra_papers.${index}.name`)}
                placeholder={t('مثال: شهادة الفحص الدوري')}
                maxLength={150}
              />
              <FieldError message={rowErrors?.name?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={field('number')}>{t('الرقم')}</Label>
              <Input id={field('number')} {...register(`extra_papers.${index}.number`)} dir="ltr" maxLength={100} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={field('issue_date')}>{t('تاريخ الإصدار')}</Label>
              <Input id={field('issue_date')} type="date" {...register(`extra_papers.${index}.issue_date`)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={field('expiry_date')}>{t('تاريخ الانتهاء')}</Label>
              <Input id={field('expiry_date')} type="date" {...register(`extra_papers.${index}.expiry_date`)} />
              <FieldError message={rowErrors?.expiry_date?.message} />
              {paper?.expiry_date ? <ExpiryBadge date={paper.expiry_date} /> : null}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor={field('notes')}>{t('ملاحظات')}</Label>
              <textarea id={field('notes')} {...register(`extra_papers.${index}.notes`)} rows={2} maxLength={1000} className="input w-full" />
            </div>
            <PaperFiles index={index} control={control} filePath={filePath} />
            <div className="flex justify-end md:col-span-2">
              <Button
                type="button"
                variant="ghost"
                className="text-red-600 hover:bg-red-50"
                onClick={() => {
                  remove(index)
                  setOpen(null)
                }}
              >
                <Trash2 className="h-4 w-4" />
                {t('حذف الكارد')}
              </Button>
            </div>
          </PaperCard>
        )
      })}

      <button
        type="button"
        onClick={addCard}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 px-6 py-4 text-sm font-semibold text-navy-700 transition-colors hover:border-navy-300 hover:bg-navy-50/50"
      >
        <SquarePlus className="h-5 w-5" />
        {t('إضافة كارد')}
      </button>
    </>
  )
}
