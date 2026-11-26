import { useRef, useState, type ReactNode } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { ChevronDown, Paperclip, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import { MAX_ATTACHMENT_BYTES } from '../../hooks/useTransportDocumentTypes'
import type { PendingNamedFile } from '../../utils/uploadPendingAttachments'

interface PendingFilePickerProps {
  label: string
  files: File[]
  onChange: (files: File[]) => void
  compact?: boolean
}

/**
 * Picks files before the record exists; the page uploads them right after
 * saving. Several files per type are allowed.
 */
export function PendingFilePicker({ label, files, onChange, compact = false }: PendingFilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div className={cn('flex flex-wrap items-center gap-2', compact ? 'text-xs' : 'text-sm')}>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept=".pdf,image/*"
        multiple
        onChange={(event) => {
          const picked = Array.from(event.target.files ?? [])
          event.target.value = ''
          const tooBig = picked.filter((file) => file.size > MAX_ATTACHMENT_BYTES)
          if (tooBig.length > 0) toast.error(t('حجم الملف يتجاوز 20 ميجابايت'))
          const accepted = picked.filter((file) => file.size <= MAX_ATTACHMENT_BYTES)
          if (accepted.length > 0) onChange([...files, ...accepted])
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 bg-white font-medium text-slate-600 transition-colors hover:border-navy-400 hover:text-navy-700',
          compact ? 'h-8 px-2.5' : 'h-9 px-3'
        )}
      >
        <Paperclip className="h-3.5 w-3.5" />
        {label}
      </button>
      {files.map((file, index) => (
        <span
          key={`${file.name}-${index}`}
          className="inline-flex max-w-[220px] items-center gap-1 rounded-md bg-navy-50 px-2 py-1 text-xs text-navy-800"
        >
          <span className="truncate" dir="ltr">
            {file.name}
          </span>
          <button
            type="button"
            onClick={() => onChange(files.filter((_, i) => i !== index))}
            className="text-navy-400 hover:text-red-600"
            aria-label={t('إزالة الملف')}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
    </div>
  )
}

/**
 * Extra files picked before saving, each with the name the employee types.
 * The name is asked first; the file dialog opens only once it is filled.
 */
export function PendingExtraFiles({
  files,
  onChange,
  compact = false,
}: {
  files: PendingNamedFile[]
  onChange: (files: PendingNamedFile[]) => void
  compact?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string | null>(null)

  return (
    <div className={cn('space-y-2', compact ? 'text-xs' : 'text-sm')}>
      {files.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {files.map((item, index) => (
            <li
              key={`${item.title}-${index}`}
              className="inline-flex max-w-[260px] items-center gap-1 rounded-md bg-navy-50 px-2 py-1 text-xs text-navy-800"
            >
              <span className="font-semibold">{item.title}</span>
              <span className="truncate text-navy-500" dir="ltr">
                {item.file.name}
              </span>
              <button
                type="button"
                onClick={() => onChange(files.filter((_, i) => i !== index))}
                className="text-navy-400 hover:text-red-600"
                aria-label={t('إزالة الملف')}
              >
                <X className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex flex-wrap items-start gap-2">
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept=".pdf,image/*"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            if (file.size > MAX_ATTACHMENT_BYTES) {
              toast.error(t('حجم الملف يتجاوز 20 ميجابايت'))
              return
            }
            onChange([...files, { title: title.trim(), file }])
            setTitle('')
          }}
        />
        <div className="space-y-1">
          <input
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              setError(null)
            }}
            placeholder={t('اسم الملف')}
            maxLength={255}
            className={cn('input w-52', compact ? 'h-8 text-xs' : 'h-9 text-sm')}
            onKeyDown={(event) => {
              // Enter here must not submit the whole intake form.
              if (event.key === 'Enter') event.preventDefault()
            }}
          />
          {error ? <p className="text-xs text-red-500">{error}</p> : null}
        </div>
        <button
          type="button"
          onClick={() => {
            if (!title.trim()) {
              setError(t('اكتب اسم الملف أولًا'))
              return
            }
            inputRef.current?.click()
          }}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 bg-white font-medium text-slate-600 transition-colors hover:border-navy-400 hover:text-navy-700',
            compact ? 'h-8 px-2.5' : 'h-9 px-3'
          )}
        >
          <Paperclip className="h-3.5 w-3.5" />
          {t('إضافة ملف آخر')}
        </button>
      </div>
    </div>
  )
}

/** Labelled on/off switch for "this container differs from the shipment". */
export function ToggleSwitch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  disabled?: boolean
}) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2 text-sm', disabled && 'cursor-not-allowed opacity-60')}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-navy-800' : 'bg-slate-300'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-[18px] rtl:-translate-x-[18px]' : 'translate-x-0.5 rtl:-translate-x-0.5'
          )}
        />
      </button>
      <span className="text-slate-700">{label}</span>
    </label>
  )
}

/** Shared building blocks for the transport shipment create / edit forms. */

export function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-red-500">{t(message)}</p>
}

export function Required() {
  return <span className="text-red-500"> *</span>
}

interface FormStepProps {
  step: number
  title: string
  /** Short hint next to the title. */
  hint?: string
  /** Right-aligned header content, e.g. a date field or a counter. */
  aside?: ReactNode
  children: ReactNode
  id?: string
}

/** A numbered, compact form section so long forms read as a short sequence. */
export function FormStep({ step, title, hint, aside, children, id }: FormStepProps) {
  return (
    <section id={id} className="card scroll-mt-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-100 px-5 py-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-semibold text-white">
          {step}
        </span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
        {hint ? <span className="text-xs text-slate-500">{hint}</span> : null}
        {aside ? <div className="ms-auto">{aside}</div> : null}
      </header>
      <div className="p-5">{children}</div>
    </section>
  )
}

interface ChoiceChipsProps<T extends string> {
  label: ReactNode
  options: readonly T[]
  labels: Record<T, string>
  registration: UseFormRegisterReturn
  error?: string
  className?: string
}

/**
 * Radio group rendered as chips — every option visible, one click to pick.
 * Bound with `register`, so it behaves like the select it replaces.
 */
export function ChoiceChips<T extends string>({
  label,
  options,
  labels,
  registration,
  error,
  className,
}: ChoiceChipsProps<T>) {
  return (
    <fieldset className={cn('space-y-1.5', className)}>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input type="radio" value={option} {...registration} className="peer sr-only" />
            <span
              className={cn(
                'inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 transition-colors',
                'hover:border-navy-300 hover:bg-navy-50',
                'peer-checked:border-navy-800 peer-checked:bg-navy-800 peer-checked:text-white',
                'peer-focus-visible:ring-2 peer-focus-visible:ring-navy-700/30',
                'peer-disabled:cursor-not-allowed peer-disabled:opacity-60'
              )}
            >
              {t(labels[option])}
            </span>
          </label>
        ))}
      </div>
      <FieldError message={error} />
    </fieldset>
  )
}

interface MoreDetailsProps {
  label: string
  /** Start open — e.g. when the hidden fields already hold values. */
  defaultOpen?: boolean
  children: ReactNode
}

/** Collapsible block for optional fields that most shipments leave empty. */
export function MoreDetails({ label, defaultOpen = false, children }: MoreDetailsProps) {
  // Follows `defaultOpen` (values may load after mount) until the user toggles.
  const [toggled, setToggled] = useState<boolean | null>(null)
  const open = toggled ?? defaultOpen
  return (
    <div className="mt-4 border-t border-dashed border-slate-200 pt-3">
      <button
        type="button"
        onClick={() => setToggled(!open)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:text-navy-900"
        aria-expanded={open}
      >
        <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
        {label}
      </button>
      {open ? <div className="mt-3">{children}</div> : null}
    </div>
  )
}
