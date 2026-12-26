import * as React from 'react'
import { CalendarDays } from 'lucide-react'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import { dateTextToIso, isoToDateText, maskDateText, type DateInputKind } from '@/lib/dateInput'

export interface DateInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  type?: DateInputKind
}

/** Classes that place the field in its parent; they belong on the wrapper, the rest on the text box. */
const LAYOUT_CLASS = /^(?:[a-z0-9-]+:)*-?(?:w|min-w|max-w|flex|grow|shrink|basis|self|justify-self|col|row|order|m[trblxyse]?)-|^(?:[a-z0-9-]+:)*(?:grow|shrink)$/

const setNativeValue = (node: HTMLInputElement, value: string) =>
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(node, value)

/**
 * Date (and date-time) field that always reads day/month/year.
 *
 * The browser draws its own date field in the browser's language (month first
 * in English), and a page cannot change that. So the user types in a text box,
 * and a hidden native field keeps the real YYYY-MM-DD value: `ref`, `value`,
 * `onChange`, `onBlur`, `min` and `max` work exactly as on <input type="date">,
 * and the calendar is still the browser's.
 */
export const DateInput = React.forwardRef<HTMLInputElement, DateInputProps>(
  (
    {
      type = 'date', className, id, placeholder, title, style, autoFocus, disabled, readOnly,
      onChange, onKeyDown, onFocus,
      'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy, 'aria-invalid': ariaInvalid,
      ...nativeProps
    },
    forwardedRef,
  ) => {
    const textRef = React.useRef<HTMLInputElement>(null)
    const nativeRef = React.useRef<HTMLInputElement | null>(null)
    const hookedNode = React.useRef<HTMLInputElement | null>(null)
    const committing = React.useRef(false)
    const latestText = React.useRef('')
    const [text, setText] = React.useState('')
    const [badText, setBadText] = React.useState(false)

    const showText = React.useCallback((next: string) => {
      latestText.current = next
      setText(next)
      setBadText(false)
    }, [])

    /** Shows the native value, without wiping a date the user is still typing. */
    const syncFromNative = React.useCallback(() => {
      const node = nativeRef.current
      if (!node || committing.current) return
      const typed = dateTextToIso(latestText.current, type)
      if (typed === node.value) return
      if (!typed && latestText.current && document.activeElement === textRef.current) return
      showText(isoToDateText(node.value, type))
    }, [showText, type])

    const attachNative = React.useCallback(
      (node: HTMLInputElement | null) => {
        nativeRef.current = node
        if (node && hookedNode.current !== node) {
          hookedNode.current = node
          // Values set from code (React, react-hook-form) raise no event, so listen on the setter.
          const inner =
            Object.getOwnPropertyDescriptor(node, 'value') ??
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')
          Object.defineProperty(node, 'value', {
            configurable: true,
            enumerable: true,
            get: () => inner?.get?.call(node) as string,
            set: (value: string) => {
              inner?.set?.call(node, value)
              syncFromNative()
            },
          })
          // react-hook-form focuses the first wrong field: send that to the visible box.
          node.focus = (options) => textRef.current?.focus(options)
          node.select = () => textRef.current?.select()
        }
        if (typeof forwardedRef === 'function') forwardedRef(node)
        else if (forwardedRef) forwardedRef.current = node
        if (node) syncFromNative()
      },
      [forwardedRef, syncFromNative],
    )

    React.useEffect(() => {
      const form = nativeRef.current?.form
      if (!form) return
      const onReset = () => window.setTimeout(() => showText(isoToDateText(nativeRef.current?.value ?? '', type)))
      form.addEventListener('reset', onReset)
      return () => form.removeEventListener('reset', onReset)
    }, [showText, type])

    // The browser reports a missing / out-of-range date on the visible box.
    React.useEffect(() => {
      const incomplete = text !== '' && !dateTextToIso(text, type)
      textRef.current?.setCustomValidity(
        incomplete ? t('تاريخ غير صحيح') : (nativeRef.current?.validationMessage ?? ''),
      )
    })

    const handleText = (event: React.ChangeEvent<HTMLInputElement>) => {
      const box = event.target
      const inputType = (event.nativeEvent as InputEvent).inputType ?? ''
      const atEnd = box.selectionStart === null || box.selectionStart === box.value.length
      const next =
        inputType.startsWith('delete') || !atEnd ? box.value.replace(/[^\d/: ]/g, '') : maskDateText(box.value, type)
      showText(next)

      const node = nativeRef.current
      const iso = dateTextToIso(next, type)
      if (!node || node.value === iso) return
      committing.current = true
      try {
        setNativeValue(node, iso)
        node.dispatchEvent(new Event('input', { bubbles: true }))
      } finally {
        committing.current = false
      }
    }

    const reportBlur = () => nativeRef.current?.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))

    const handleTextBlur = () => {
      const node = nativeRef.current
      const typed = dateTextToIso(latestText.current, type)
      if (node && (typed || node.value)) showText(isoToDateText(node.value, type))
      else setBadText(latestText.current !== '')
      reportBlur()
    }

    const handleNativeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(event)
      if (committing.current) return
      showText(isoToDateText(event.target.value, type))
      if (document.activeElement !== textRef.current) reportBlur()
    }

    const openCalendar = () => {
      try {
        nativeRef.current?.showPicker()
      } catch {
        textRef.current?.focus()
      }
    }

    const classes = (className ?? '').split(/\s+/).filter(Boolean)
    const invalid = badText || ariaInvalid

    return (
      <span className={cn('relative block w-full', classes.filter((name) => LAYOUT_CLASS.test(name)))} style={style}>
        <input
          ref={textRef}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          dir="ltr"
          value={text}
          onChange={handleText}
          onBlur={handleTextBlur}
          onFocus={onFocus}
          onKeyDown={onKeyDown}
          placeholder={placeholder || (type === 'date' ? 'dd/mm/yyyy' : 'dd/mm/yyyy hh:mm')}
          title={title}
          autoFocus={autoFocus}
          disabled={disabled}
          readOnly={readOnly}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={invalid || undefined}
          className={cn(
            classes.filter((name) => !LAYOUT_CLASS.test(name)),
            'w-full min-w-0 pr-8 text-left tabular-nums rtl:pl-8 rtl:pr-3 rtl:text-right',
            badText && 'border-red-400',
          )}
        />
        <input
          {...nativeProps}
          ref={attachNative}
          type={type}
          disabled={disabled}
          readOnly={readOnly}
          onChange={handleNativeChange}
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || readOnly}
          onClick={openCalendar}
          aria-label={t('فتح التقويم')}
          className="absolute inset-y-0 end-0 flex w-8 items-center justify-center text-slate-400 hover:text-navy-700 disabled:pointer-events-none disabled:opacity-50"
        >
          <CalendarDays className="h-4 w-4" aria-hidden />
        </button>
      </span>
    )
  },
)
DateInput.displayName = 'DateInput'
