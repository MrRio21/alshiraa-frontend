import { useState } from 'react'
import { Controller, useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { toast } from 'sonner'
import { BookUser, ChevronDown, CircleAlert, Eye, HeartPulse, IdCard, Paperclip } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { CountrySelect } from '@/features/countries/components/CountrySelect'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { cn } from '@/lib/utils'
import { employeeService } from '../api/hrServices'
import type { Employee, EmployeeIdentityFileKind } from '../types/hr.types'
import type { EmployeeFormFields } from '../utils/employeeForm'
import { t } from '@/i18n/t'

const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp'

const FILE_INPUT_CLASS =
  'block w-full text-sm text-slate-600 file:me-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200'

/** The form fields of each card: an error in one of them opens that card. */
const CARD_FIELDS: Record<EmployeeIdentityFileKind, (keyof EmployeeFormFields)[]> = {
  iqama: ['iqama_number', 'iqama_expiry_date', 'iqama_file'],
  passport: ['passport_number', 'passport_country_id', 'passport_expiry_date', 'passport_file'],
  medical_insurance: ['medical_insurance_number', 'medical_insurance_expiry_date', 'medical_insurance_file'],
}

const CARD_ORDER: EmployeeIdentityFileKind[] = ['iqama', 'passport', 'medical_insurance']

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-sm text-red-500">{message}</p> : null
}

function Required() {
  return <span className="text-red-500">*</span>
}

interface PaperCardProps {
  kind: EmployeeIdentityFileKind
  icon: React.ReactNode
  title: string
  /** Shown in the header while the card is closed (the number, if filled). */
  summary?: string
  hasFile: boolean
  hasError: boolean
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}

/** One paper as a card: the header opens and closes it. */
function PaperCard({ kind, icon, title, summary, hasFile, hasError, open, onToggle, children }: PaperCardProps) {
  const bodyId = `paper-${kind}`

  return (
    <div className={cn('card', hasError && 'border-red-300')}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={bodyId}
        className={cn(
          'flex w-full items-center gap-3 bg-slate-50 px-6 py-4 text-start transition-colors hover:bg-slate-100',
          open ? 'rounded-t-2xl border-b border-slate-100' : 'rounded-2xl'
        )}
      >
        <span className="text-navy-700">{icon}</span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
        {!open && summary && (
          <span className="min-w-0 truncate text-sm text-slate-500" dir="ltr">
            {summary}
          </span>
        )}
        <span className="ms-auto flex shrink-0 items-center gap-2">
          {hasError && <CircleAlert className="h-4 w-4 text-red-500" aria-label={t('يوجد خطأ')} />}
          {hasFile && <Paperclip className="h-4 w-4 text-slate-400" aria-label={t('يوجد مرفق')} />}
          <ChevronDown className={cn('h-5 w-5 text-slate-400 transition-transform', open && 'rotate-180')} />
        </span>
      </button>
      {/* Hidden rather than unmounted: typed values and their rules stay with the form. */}
      <div id={bodyId} hidden={!open} className="p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>
      </div>
    </div>
  )
}

interface FileFieldProps {
  kind: EmployeeIdentityFileKind
  name: 'iqama_file' | 'passport_file' | 'medical_insurance_file'
  label: string
  control: Control<EmployeeFormFields>
  error?: string
  employee?: Employee
}

/** Picks a copy of the paper; shows the stored one (if any) with a button to open it. */
function IdentityFileField({ kind, name, label, control, error, employee }: FileFieldProps) {
  const storedName = employee?.[`${kind}_file_name` as const] ?? null

  const openStored = async () => {
    if (!employee) return
    try {
      openBlobInNewTab(await downloadAuthorizedFile(employeeService.identityFilePath(employee.id, kind)))
    } catch {
      toast.error(t('تعذر فتح المرفق'))
    }
  }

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
            accept={ACCEPT}
            onChange={(e) => field.onChange(e.target.files?.[0] ?? null)}
            className={FILE_INPUT_CLASS}
          />
        )}
      />
      {storedName && (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <span>{t('المرفق الحالي')}:</span>
          <span className="truncate" dir="ltr">{storedName}</span>
          <Button type="button" variant="ghost" size="sm" onClick={openStored} aria-label={t('عرض المرفق')} title={t('عرض المرفق')}>
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      )}
      <FieldError message={error} />
    </div>
  )
}

interface Props<T extends EmployeeFormFields> {
  register: UseFormRegister<T>
  control: Control<T>
  errors: FieldErrors<T>
  /** Grows on every submit, so a failed save reopens the card with the error. */
  submitCount: number
  /** The saved record when editing (its stored copies are listed). */
  employee?: Employee
}

/**
 * Iqama, passport and medical insurance, each in its own card: one card is
 * open at a time, opening another closes the first.
 */
export function EmployeeIdentityPapersSection<T extends EmployeeFormFields>({
  register: registerProp,
  control: controlProp,
  errors: errorsProp,
  submitCount,
  employee,
}: Props<T>) {
  const register = registerProp as unknown as UseFormRegister<EmployeeFormFields>
  const control = controlProp as unknown as Control<EmployeeFormFields>
  const errors = errorsProp as FieldErrors<EmployeeFormFields>
  const required = { required: t('هذا الحقل مطلوب') }

  // The iqama is required, so its card starts open.
  const [open, setOpen] = useState<EmployeeIdentityFileKind | null>('iqama')
  const toggle = (kind: EmployeeIdentityFileKind) => setOpen((current) => (current === kind ? null : kind))

  const hasError = (kind: EmployeeIdentityFileKind) => CARD_FIELDS[kind].some((field) => errors[field] !== undefined)
  const firstWithError = CARD_ORDER.find(hasError)

  // A new error (or the same one on a later submit, after its card was closed) opens its card.
  const errorKey = firstWithError ? `${firstWithError}:${submitCount}` : null
  const [shownErrorKey, setShownErrorKey] = useState<string | null>(null)
  if (errorKey !== shownErrorKey) {
    setShownErrorKey(errorKey)
    if (firstWithError) setOpen(firstWithError)
  }

  const [iqamaNumber, passportNumber, insuranceNumber, iqamaFile, passportFile, insuranceFile] = useWatch({
    control,
    name: ['iqama_number', 'passport_number', 'medical_insurance_number', 'iqama_file', 'passport_file', 'medical_insurance_file'],
  })

  return (
    <div className="space-y-3">
      <PaperCard
        kind="iqama"
        icon={<IdCard className="h-5 w-5" />}
        title={t('الهوية / الإقامة')}
        summary={iqamaNumber}
        hasFile={!!iqamaFile || !!employee?.iqama_file_name}
        hasError={hasError('iqama')}
        open={open === 'iqama'}
        onToggle={() => toggle('iqama')}
      >
        <div className="space-y-2">
          <Label>
            {t('رقم الإقامة')} <Required />
          </Label>
          <Input {...register('iqama_number', required)} dir="ltr" />
          <FieldError message={errors.iqama_number?.message} />
        </div>
        <div className="space-y-2">
          <Label>
            {t('تاريخ انتهاء الإقامة')} <Required />
          </Label>
          <Input type="date" {...register('iqama_expiry_date', required)} />
          <FieldError message={errors.iqama_expiry_date?.message} />
        </div>
        <IdentityFileField
          kind="iqama"
          name="iqama_file"
          label={t('صورة الهوية')}
          control={control}
          error={errors.iqama_file?.message}
          employee={employee}
        />
      </PaperCard>

      <PaperCard
        kind="passport"
        icon={<BookUser className="h-5 w-5" />}
        title={t('الجواز')}
        summary={passportNumber}
        hasFile={!!passportFile || !!employee?.passport_file_name}
        hasError={hasError('passport')}
        open={open === 'passport'}
        onToggle={() => toggle('passport')}
      >
        <div className="space-y-2">
          <Label>{t('رقم الجواز')}</Label>
          <Input {...register('passport_number')} dir="ltr" />
          <FieldError message={errors.passport_number?.message} />
        </div>
        <div className="space-y-2">
          <Label>{t('دولة الجواز')}</Label>
          <Controller
            name="passport_country_id"
            control={control}
            render={({ field }) => <CountrySelect value={field.value} onChange={field.onChange} allowEmpty />}
          />
          <FieldError message={errors.passport_country_id?.message} />
        </div>
        <div className="space-y-2">
          <Label>{t('تاريخ انتهاء الجواز')}</Label>
          <Input type="date" {...register('passport_expiry_date')} />
          <FieldError message={errors.passport_expiry_date?.message} />
        </div>
        <IdentityFileField
          kind="passport"
          name="passport_file"
          label={t('مرفق الجواز')}
          control={control}
          error={errors.passport_file?.message}
          employee={employee}
        />
      </PaperCard>

      <PaperCard
        kind="medical_insurance"
        icon={<HeartPulse className="h-5 w-5" />}
        title={t('التأمين الطبي')}
        summary={insuranceNumber}
        hasFile={!!insuranceFile || !!employee?.medical_insurance_file_name}
        hasError={hasError('medical_insurance')}
        open={open === 'medical_insurance'}
        onToggle={() => toggle('medical_insurance')}
      >
        <div className="space-y-2">
          <Label>{t('رقم التأمين الطبي')}</Label>
          <Input {...register('medical_insurance_number')} dir="ltr" />
          <FieldError message={errors.medical_insurance_number?.message} />
        </div>
        <div className="space-y-2">
          <Label>{t('تاريخ انتهاء التأمين الطبي')}</Label>
          <Input type="date" {...register('medical_insurance_expiry_date')} />
          <FieldError message={errors.medical_insurance_expiry_date?.message} />
        </div>
        <IdentityFileField
          kind="medical_insurance"
          name="medical_insurance_file"
          label={t('مرفق التأمين الطبي')}
          control={control}
          error={errors.medical_insurance_file?.message}
          employee={employee}
        />
      </PaperCard>
    </div>
  )
}
